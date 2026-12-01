// Summarises Lighthouse + axe reports and exits non-zero if a gate fails.
// Performance is reported but only warned on: shared CI runners are too noisy
// for a hard performance gate, and listing photos come from a third-party CDN.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const dir = process.argv[2] ?? '/reports';
const GATES = { accessibility: 1.0, 'best-practices': 0.95, seo: 0.9 };
const PERF_WARN = 0.8;

let failed = false;
const lines = ['## Audit summary', '', '| Run | Performance | Accessibility | Best practices | SEO |', '|---|---|---|---|---|'];

for (const preset of ['mobile', 'desktop']) {
  const lhr = JSON.parse(readFileSync(join(dir, `lighthouse-${preset}.report.json`), 'utf8'));
  const score = (id) => lhr.categories[id].score;
  const cell = (id) => {
    const s = score(id);
    const gate = GATES[id];
    const bad = gate !== undefined && s < gate;
    if (bad) failed = true;
    const warn = id === 'performance' && s < PERF_WARN;
    return `${Math.round(s * 100)}${bad ? ' ❌' : warn ? ' ⚠️' : ''}`;
  };
  lines.push(
    `| Lighthouse ${preset} | ${cell('performance')} | ${cell('accessibility')} | ${cell('best-practices')} | ${cell('seo')} |`
  );

  // List any failing audits in gated categories so the fix is obvious.
  for (const id of Object.keys(GATES)) {
    for (const ref of lhr.categories[id].auditRefs) {
      const audit = lhr.audits[ref.id];
      if (ref.weight > 0 && audit.score !== null && audit.score < 1) {
        lines.push(`|  ↳ ${preset} ${id}: \`${ref.id}\` | ${audit.title} | | | |`);
      }
    }
  }
}

const axeRuns = readdirSync(dir)
  .filter((f) => /^axe-\d+\.json$/.test(f))
  .sort()
  .flatMap((f) => JSON.parse(readFileSync(join(dir, f), 'utf8')));
if (axeRuns.length === 0) {
  console.error('No axe results found');
  failed = true;
}
lines.push('', '| axe-core page | Violations | Incomplete (manual check) |', '|---|---|---|');
for (const run of axeRuns) {
  if (run.violations.length) failed = true;
  const v = run.violations.map((x) => `${x.id} (${x.nodes.length})`).join(', ') || '0';
  const inc = run.incomplete.map((x) => x.id).join(', ') || '0';
  lines.push(`| ${run.url} | ${v} | ${inc} |`);
}

lines.push('', failed ? '**Result: FAILED**' : '**Result: PASSED**');
const summary = lines.join('\n');
writeFileSync(join(dir, 'summary.md'), summary + '\n');
console.log(summary);
process.exit(failed ? 1 : 0);
