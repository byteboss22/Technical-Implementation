# Production Operations Runbook

This runbook operates the PostgreSQL, Redis, Express and unprivileged NGINX
stack in `docker-compose.prod.yml`. Commands run from the repository root.

**Deployment status (December 15, 2026):** verified locally at
`http://localhost:8080`. Cloud hosting has not been provisioned and no public
staging URL has been verified. Replace `SERVER_IP_OR_DOMAIN` below with the
actual host before running the cloud steps. Do not submit localhost as a live URL.

## 1. Service endpoints and access

| Service | Local verification | Cloud staging after provisioning |
|---|---|---|
| Frontend | `http://localhost:8080` | `http://SERVER_IP_OR_DOMAIN` when `WEB_PORT=80` |
| Listing API | `http://localhost:8080/api/properties` | `http://SERVER_IP_OR_DOMAIN/api/properties` |
| API health | `http://127.0.0.1:5000/health` **inside API container** | Same private endpoint |
| PostgreSQL / Redis | Docker network only; no host ports | Docker network only; no host ports |

NGINX proxies `/api/` to the API. `/health` is not a public health endpoint;
NGINX's SPA fallback at that path must not be interpreted as API health.
A provider's HTTPS reverse proxy can terminate TLS in front of NGINX; set
`FRONTEND_URL` to the actual HTTPS origin in that case.

## 2. First deployment on an Ubuntu 24.04 VM

Prerequisites: a team-owned VM, SSH access, Git, enough disk space for Docker
builds and backups, and a chosen public origin. Provisioning is not performed by
these instructions. Configure the cloud firewall to allow the web port and SSH
from the operator's address; keep 5432, 6379 and 5000 private. When using HTTPS,
configure the provider's certificate/proxy and allow 443 too.

Install Docker from the official apt repository:

```bash
sudo apt-get update
sudo apt-get install -y ca-certificates curl git
sudo install -m 0755 -d /etc/apt/keyrings
sudo curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
sudo chmod a+r /etc/apt/keyrings/docker.asc
sudo tee /etc/apt/sources.list.d/docker.sources >/dev/null <<EOF_DOCKER
Types: deb
URIs: https://download.docker.com/linux/ubuntu
Suites: $(. /etc/os-release && echo "$VERSION_CODENAME")
Components: stable
Architectures: $(dpkg --print-architecture)
Signed-By: /etc/apt/keyrings/docker.asc
EOF_DOCKER
sudo apt-get update
sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
sudo docker version
sudo docker compose version
```

Use `sudo docker` if the deployment user is not already authorized to operate
Docker. In the remaining examples, `docker` assumes that access is configured.

```bash
git clone https://github.com/byteboss22/Technical-Implementation.git
cd Technical-Implementation
# Replace this value with the VM's real public IP or domain.
STAGING_ORIGIN=http://SERVER_IP_OR_DOMAIN
bash scripts/generate-prod-env.sh "$STAGING_ORIGIN"
# On Ubuntu, publish NGINX on host port 80 for the assignment's HTTP demo.
sed -i 's/^WEB_PORT=.*/WEB_PORT=80/' .env.production
chmod 600 .env.production
export COMPOSE_PROJECT_NAME=real-estate-prod
docker compose --env-file .env.production -f docker-compose.prod.yml up -d --build --wait
```

Generate credentials only on the first deployment. The generator refuses to
overwrite an existing file. Never use `.env.example` passwords on the cloud VM,
and never commit or screenshot `.env.production`.

## 3. Operator shell setup and health checks

Set the **same Compose project on every operation**; changing it creates new
volumes rather than opening the original database. On a new VM use:

```bash
export COMPOSE_PROJECT_NAME=real-estate-prod
dc() { docker compose --env-file .env.production -p "$COMPOSE_PROJECT_NAME" -f docker-compose.prod.yml "$@"; }
dc ps
```

On the existing local environment, detect its project instead:

```bash
export COMPOSE_PROJECT_NAME="$(docker inspect --format '{{index .Config.Labels "com.docker.compose.project"}}' real_estate_api_prod)"
dc() { docker compose --env-file .env.production -p "$COMPOSE_PROJECT_NAME" -f docker-compose.prod.yml "$@"; }
```

Verify all of the following:

```bash
dc exec -T api node -e 'fetch("http://127.0.0.1:5000/health").then(async r=>{console.log(await r.text());if(!r.ok)process.exitCode=1}).catch(()=>{process.exitCode=1})'
dc exec -T api whoami       # node
dc exec -T web whoami       # nginx
docker port real_estate_postgres_prod  # no output
docker port real_estate_redis_prod     # no output
docker port real_estate_api_prod       # no output
```

From another machine, open the real public origin, check the listing API, and run
the Playwright gate with `PLAYWRIGHT_BASE_URL` set to that origin. The test report
includes screenshots and axe results at 390, 768 and 1440 pixels. Check the browser
Console on the live site too; the automated suite checks unhandled JavaScript
errors but does not certify all possible console/network messages.

## 4. Standard deployment and updates

Deploy merged, green commits on `main`. Confirm the worktree is clean first.
Application/database migrations run at API startup. There is a brief service
interruption during container replacement; this single-VM setup is not a
zero-downtime deployment.

```bash
git status --short                 # must be empty; preserve any operator changes
mkdir -p .deploy-state
# Run only while the current release is healthy:
git rev-parse HEAD > .deploy-state/last-good-commit
bash scripts/backup-db.sh
git fetch origin
git switch main
git merge --ff-only origin/main
dc build api web
dc up -d --no-build --wait
# Repeat the health, user, listing and browser checks in section 3.
```

Do not overwrite the last-good commit after a failed release. Keep the pre-release
backup off the VM as well as locally. `.deploy-state/`, `backups/` and credentials
are ignored by Git and excluded from Docker build contexts.

## 5. Manual RESO job and queue inspection

This project's worker is a **read-only feed validation drill**, not a real MLS
importer. It is not scheduled every 15 minutes. `RESO_API_BASE_URL` must point to
a trusted endpoint returning a RESO-style `value` array. No upstream credential
or raw response body is logged. Set it securely in `.env.production`, then apply
configuration with `dc up -d api` (a restart alone does not reload Compose env).

Trigger a job without printing the admin token:

```bash
dc exec -T api node - <<'JS'
(async () => {
  const response = await fetch('http://127.0.0.1:5000/api/admin/trigger-sync', {
    method: 'POST',
    headers: { 'x-admin-api-key': process.env.ADMIN_TOKEN || process.env.ADMIN_API_KEY },
  });
  console.log(response.status, await response.text());
  if (response.status !== 202) process.exitCode = 1;
})().catch(() => { console.error('Trigger failed'); process.exitCode = 1; });
JS
dc logs --since 10m api
```

Expect HTTP 202 and a job ID. Authenticated triggers are limited to 5 per hour.
Jobs have 3 total attempts, approximately 2- then 4-second retry delays, and
remain in the Redis failed set after final failure. Redis has persistent AOF
storage and no published port. Never clear its volume to fix a failed job.

For the optional local fixture only, combine `docker-compose.chaos.yml` with the
production file. Keep the same project name. The healthy `/Property` and broken
`/500` endpoints exercise the queue without real MLS traffic. Cloud deployment
does not require the fixture.

## 6. Database backup and restore rehearsal

Create a timestamped custom-format PostgreSQL backup:

```bash
bash scripts/backup-db.sh
# Or choose a non-existing filename:
bash scripts/backup-db.sh backups/pre-release.dump
```

The helper uses the DB container's configured user and database, writes the file
with owner-only permissions, and refuses to overwrite a previous backup. Copy
backups through your approved encrypted storage/SSH process. Schedule backups
according to the data-loss window your team accepts; backups on the same VM alone
do not protect against VM or disk loss. Backup credentials/roles separately in
secure team storage; the dump excludes role ownership and grants.

Restore a trusted backup into a **new** database first:

```bash
bash scripts/restore-db.sh backups/pre-release.dump restore_rehearsal_20261215
```

The helper refuses to reuse an existing database, restores in a single transaction,
and reports restored listing count. Verify schema migrations, table counts and
representative records before considering the backup usable. A failed restore
leaves the new target available for investigation; it never overwrites the live DB.

**Tested December 15, 2026:** a local production backup restored all 9 listings into
`capstone_restore_check_20261215`; source/restored listing count and full-row checksum
matched (`9:b28ad88708a4d0b0f1d7bd5ee7a52fad`). The disposable target was removed
following verification. The original database stayed online and unchanged.
Transcript: `reports/capstone-backup-restore.txt` (local, ignored by Git).

For a real disaster, restore into a new database as above. Stop API writes, select
the restored database by securely updating **both** `POSTGRES_DB` and the database
name in `DATABASE_URL`, and apply with `dc up -d db api`. The restored database must
already exist in the original volume. Verify health and records before reopening
traffic. Keep the original database until recovery is accepted. Cutover to a backup
loses writes after its timestamp unless you reconcile them first.

## 7. Emergency application rollback

First establish whether the incident is application code, configuration, a provider
outage, or a database migration. For a compatible code rollback:

```bash
GOOD_COMMIT=$(cat .deploy-state/last-good-commit)
git show --no-patch --oneline "$GOOD_COMMIT"
# Confirm this is the intended previously healthy release and worktree is clean.
git switch --detach "$GOOD_COMMIT"
dc build api web
dc up -d --no-build --wait
# Repeat the health, listing and browser checks in section 3.
```

Keep the same `.env.production`, project name and volumes. Do not run `down -v`.
A code rollback does not undo schema changes: check compatibility before running
an older app against newer migrations. When schema recovery is necessary, use the
new-database restore and cutover procedure in section 6. Rebuilding an older commit
can pick up new base-image packages; preserve known-good images in the team's
registry when an exact binary rollback is required.

After fixing the release in a reviewed PR, `git switch main`, fast-forward from
`origin/main`, and repeat the normal deployment procedure. Record incident times,
release hashes, backup filename, symptoms and verification in the team incident log.

## 8. CI gate and final evidence

`build-and-audit` depends on the server and client lint/typecheck/test/build jobs,
starts the production stack, runs Playwright + axe-core and keyboard tests, then
runs the existing Lighthouse and seven-page axe audits. Failed prerequisite jobs
must not make the required gate pass. Reports are uploaded even on failure, and
CI alone uses `down -v` for its disposable volumes.

Protect `main` by requiring pull requests and the successful
`build-and-audit`, server and client checks. Keep administrator enforcement on and
force pushes/deletion off. The required approval count is **0** for this solo
submission, following the professor's solo-work allowance reported by the user.
The handout's team workflow calls for one approval; a team using this repository
should require an independent reviewer. Solo PRs still require all three green
GitHub Actions checks before merging.

For submission, capture the PR checks showing `build-and-audit` green, non-root
user output, the live staging page and URL, and the backup/restore results. Link
this runbook and `EVIDENCE.md`'s chaos results. Record a real public staging URL only
after the deployment, external checks and Console inspection pass.

## References

- [Docker Engine installation on Ubuntu](https://docs.docker.com/engine/install/ubuntu/)
- [PostgreSQL 16 pg_restore](https://www.postgresql.org/docs/16/app-pgrestore.html)
- [Playwright accessibility testing](https://playwright.dev/docs/accessibility-testing)
- [GitHub protected branches](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches)
