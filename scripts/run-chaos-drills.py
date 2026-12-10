#!/usr/bin/env python3
"""Local production-container drills. Restores the DB, photo and healthy fixture.
Use --interactive to pause for browser screenshots and keyboard recovery.
"""
import argparse
import json
import os
from pathlib import Path
import subprocess
import time
import urllib.error
import urllib.request

ROOT = Path(__file__).resolve().parents[1]
os.chdir(ROOT)
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--interactive', action='store_true')
args = parser.parse_args()
REPORT = ROOT / 'reports/chaos-drill-log.txt'
REPORT.parent.mkdir(exist_ok=True)
log = REPORT.open('w')


def note(message):
    print(message, flush=True)
    log.write(message + '\n')
    log.flush()


def run(command, **kwargs):
    result = subprocess.run(command, text=True, capture_output=True, **kwargs)
    if result.returncode:
        raise RuntimeError(f'{command[0]} failed: {result.stderr[-1500:]}')
    return result.stdout.strip()


def sql(statement):
    return run(['docker', 'exec', '-i', 'real_estate_postgres_prod', 'sh', '-c',
                'exec psql -X -A -t -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB"'], input=statement)


def request(path='/api/properties'):
    try:
        with urllib.request.urlopen('http://localhost:8080' + path, timeout=12) as response:
            return response.status, response.read().decode()
    except urllib.error.HTTPError as error:
        return error.code, error.read().decode()


def pause(message):
    if args.interactive:
        note(message)
        result = input('Capture the browser screenshot, then enter PASS / FAIL / NOT RUN with any notes: ')
        note('Manual browser observation (user reported): ' + result)


def require(condition, message):
    if not condition:
        raise RuntimeError(message)


def wait_for_api():
    for _ in range(30):
        try:
            if request('/health')[0] == 200 and request()[0] == 200:
                return
        except (OSError, TimeoutError):
            pass
        time.sleep(1)
    raise RuntimeError('API did not recover within 30 seconds')


def enqueue():
    code = """(async()=>{const r=await fetch('http://localhost:5000/api/admin/trigger-sync',{
      method:'POST',headers:{'x-admin-api-key':process.env.ADMIN_TOKEN||process.env.ADMIN_API_KEY}});
      if(r.status!==202)throw Error('Trigger returned '+r.status);
      console.log(JSON.stringify(await r.json()));})().catch(e=>{console.error(e.message);process.exit(1)})"""
    result = json.loads(run(['docker', 'exec', 'real_estate_api_prod', 'node', '-e', code]))
    note('Authenticated trigger: HTTP 202 ' + json.dumps(result))
    return result['jobId']


def wait_for_job(job_id, state):
    code = """(async()=>{const {Queue}=require('bullmq');const q=new Queue('mls-sync-queue',{
      connection:{host:'redis',port:6379}});try{const j=await q.getJob(process.argv[1]);
      console.log(JSON.stringify({id:j.id,state:await j.getState(),attemptsMade:j.attemptsMade,
      failedReason:j.failedReason,result:j.returnvalue}));}finally{await q.close()}})()
      .catch(e=>{console.error(e.message);process.exit(1)})"""
    for _ in range(30):
        result = json.loads(run(['docker', 'exec', 'real_estate_api_prod', 'node', '-e', code, job_id]))
        if result['state'] == state:
            note('Redis job: ' + json.dumps(result))
            return result
        time.sleep(0.5)
    raise RuntimeError(f'Job {job_id} did not reach {state}')


project = run(['docker', 'inspect', '--format', '{{index .Config.Labels "com.docker.compose.project"}}',
               'real_estate_api_prod'])
compose = ['docker', 'compose', '--env-file', '.env.production', '-p', project,
           '-f', 'docker-compose.prod.yml', '-f', 'docker-compose.chaos.yml']
photo = None
db_stopped = False
upstream_changed = False
try:
    note('Chaos drills — ' + time.strftime('%Y-%m-%d %H:%M:%S %Z'))
    note('Docker Compose project: ' + project)
    wait_for_api()
    require(request()[0] == 200, 'Listings unavailable; wait for any rate-limit window to expire')
    baseline = sql("SELECT count(*) || ':' || md5(string_agg(row_to_json(p)::text, '' ORDER BY id)) FROM properties p;")
    note('Baseline listing count/checksum: ' + baseline)
    started = run(['docker', 'inspect', '--format', '{{.State.StartedAt}}', 'real_estate_api_prod'])
    pause('BEFORE DRILL: Open http://localhost:8080 and confirm property cards are visible. Keep this page open.')
    note('$ docker stop real_estate_postgres_prod')
    db_stopped = True
    run(['docker', 'stop', 'real_estate_postgres_prod'])
    status, body = request()
    note(f'Database stopped: HTTP {status}; {body}')
    require(status == 500, 'Expected bounded HTTP 500 during database outage')
    require(started == run(['docker', 'inspect', '--format', '{{.State.StartedAt}}', 'real_estate_api_prod']),
            'API restarted during outage')
    note('API process remained running (start timestamp unchanged).')
    pause('DATABASE OUTAGE: Reload the browser. Capture the red Service Temporarily Unavailable alert, Retry Connection button, header and filters. Check Console for unhandled errors.')
    note('$ docker start real_estate_postgres_prod')
    run(['docker', 'start', 'real_estate_postgres_prod'])
    db_stopped = False
    wait_for_api()
    require(request()[0] == 200, 'Listings did not recover')
    note('Database restored: HTTP 200; listings recovered without restarting the API.')
    pause('RECOVERY: Do not refresh. Tab to Retry Connection and press Enter. Confirm the alert disappears and cards return; capture the recovered page.')

    photo = sql("SELECT image_url FROM properties WHERE id='prop-101';")
    require(bool(photo), 'prop-101 not found')
    sql("UPDATE properties SET image_url='https://broken-domain.invalid/missing-house.jpg' WHERE id='prop-101';")
    status, body = request()
    require(status == 200 and any(p['id'] == 'prop-101' and 'broken-domain.invalid' in p['imageUrl']
                                 for p in json.loads(body)), 'Dead image was not served by the API')
    note('Broken photo injected into prop-101 and confirmed in API response. Other listing data retained.')
    pause('BROKEN MEDIA: Reload. Capture the gray Property Photo Unavailable placeholder and neighboring cards. Confirm original alt text in browser accessibility tools.')
    # Literal escaping is confined to the saved database value, not shell execution.
    sql("UPDATE properties SET image_url='" + photo.replace("'", "''") + "' WHERE id='prop-101';")
    photo = None
    note('Original prop-101 photo URL restored.')

    note('UPSTREAM FAILURE: Switching only the API to the local HTTP 500 fixture.')
    upstream_changed = True
    env = {**os.environ, 'CHAOS_RESO_URL': 'http://reso-fixture:8081/500'}
    run(compose + ['up', '-d', '--no-deps', 'api'], env=env)
    wait_for_api()
    since = time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime())
    job_id = enqueue()
    result = wait_for_job(job_id, 'failed')
    require(result['attemptsMade'] == 3, 'Expected three total BullMQ attempts')
    require('HTTP 500' in result['failedReason'], 'Job failed for a reason other than HTTP 500')
    # docker sends console.warn to stderr; collect both output streams.
    process = subprocess.run(['docker', 'logs', '--since', since, 'real_estate_api_prod'],
                             capture_output=True, text=True, check=True)
    note('Worker logs (timestamps show exponential retry spacing):')
    note('\n'.join(sorted(line for line in (process.stdout + process.stderr).splitlines() if f'job={job_id} ' in line)))
    unchanged = sql("SELECT count(*) || ':' || md5(string_agg(row_to_json(p)::text, '' ORDER BY id)) FROM properties p;")
    note('After failure listing count/checksum: ' + unchanged)
    require(unchanged == baseline, 'Listing data changed during drills')
    require(request()[0] == 200, 'API unavailable after failed upstream job')
    note('PASS: failed job retained in Redis; API responds; all listing rows unchanged.')
    run(compose + ['up', '-d', '--no-deps', 'api'], env={**os.environ, 'CHAOS_RESO_URL': 'http://reso-fixture:8081/Property'})
    upstream_changed = False
    wait_for_api()
    success = wait_for_job(enqueue(), 'completed')
    require(success['result']['received'] == 1, 'Healthy fixture response not processed')
    note('PASS: healthy local feed restored; subsequent read-only feed check completed.')
    note('UI fallback, keyboard retry and timeout have automated tests. Browser screenshots and VoiceOver results require a manual run; no manual pass is claimed here.')
finally:
    if db_stopped:
        run(['docker', 'start', 'real_estate_postgres_prod'])
    if photo is not None:
        sql("UPDATE properties SET image_url='" + photo.replace("'", "''") + "' WHERE id='prop-101';")
    if upstream_changed:
        run(compose + ['up', '-d', '--no-deps', 'api'], env={**os.environ, 'CHAOS_RESO_URL': 'http://reso-fixture:8081/Property'})
    log.close()
print('Saved:', REPORT)
