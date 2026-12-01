// Phase 5: first-of-month partner reports.
//   npm run report -- --month 2026-12 [--out ../marketing/reports]
// Prints one Markdown report per partner, or writes them to --out.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Pool } from 'pg';
import { parseMonth } from '../inputs';
import { buildMonthlyReport, formatPartnerReport } from '../reports';

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

async function main() {
  const now = new Date();
  const lastMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1));
  const month = arg('month') ?? lastMonth.toISOString().slice(0, 7);
  const parsed = parseMonth(month);
  if (!parsed.ok) throw new Error(parsed.error);

  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  try {
    const report = await buildMonthlyReport(pool, parsed.value);
    const out = arg('out');
    if (out) mkdirSync(out, { recursive: true });
    for (const p of report.partners) {
      const md = formatPartnerReport(report, p);
      if (out) {
        const file = join(out, `${report.month}-${p.id}.md`);
        writeFileSync(file, md);
        console.log(`wrote ${file}`);
      } else {
        console.log(md);
      }
    }
    if (report.partners.length === 0) console.log(`No partners to report for ${report.month}.`);
  } finally {
    await pool.end();
  }
}

main().catch((err) => {
  console.error(err.message ?? err);
  process.exit(1);
});
