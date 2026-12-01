import type { Pool } from 'pg';

/** Phase 5 benchmark: typical Google/Facebook real estate CPC range, in dollars. */
export const BENCHMARK_CPC = { low: 2.5, high: 4.5 } as const;

export interface PartnerReport {
  type: 'sponsor' | 'featured-listing';
  id: string;
  name: string;
  placement: string;
  monthlyPrice: number; // dollars
  impressions: number;
  uniqueClicks: number;
  ctr: number | null; // uniqueClicks / impressions
  eCpc: number | null; // monthlyPrice / uniqueClicks
  benchmark: 'below' | 'within' | 'above' | 'no-clicks';
  leads?: number; // featured listings: direct-to-agent inquiries
}

export interface MonthlyReport {
  month: string;
  generatedAt: string;
  benchmarkCpc: typeof BENCHMARK_CPC;
  partners: PartnerReport[];
}

function rate(price: number, clicks: number, impressions: number) {
  const ctr = impressions > 0 ? clicks / impressions : null;
  const eCpc = clicks > 0 ? price / clicks : null;
  const benchmark: PartnerReport['benchmark'] =
    eCpc === null
      ? 'no-clicks'
      : eCpc < BENCHMARK_CPC.low
        ? 'below'
        : eCpc <= BENCHMARK_CPC.high
          ? 'within'
          : 'above';
  return { ctr, eCpc, benchmark };
}

/**
 * Per-partner totals for [start, end). Includes paying sponsors and featured
 * listings, plus anything that received traffic in the month.
 */
export async function buildMonthlyReport(
  pool: Pool,
  { month, start, end }: { month: string; start: string; end: string }
): Promise<MonthlyReport> {
  const sponsors = await pool.query(
    `SELECT s.id, s.business_name AS name, s.placement, s.monthly_price_cents,
            COUNT(e.id) FILTER (WHERE e.kind = 'impression') AS impressions,
            COUNT(DISTINCT e.page_view_id) FILTER (WHERE e.kind = 'click') AS unique_clicks
       FROM sponsors s
       LEFT JOIN events e
         ON e.subject_type = 'sponsor' AND e.subject_id = s.id
        AND e.created_at >= $1::date AND e.created_at < $2::date
      WHERE s.status <> 'preview'
      GROUP BY s.id
     HAVING s.monthly_price_cents > 0 OR COUNT(e.id) > 0
      ORDER BY s.id`,
    [start, end]
  );

  const listings = await pool.query(
    `SELECT p.id, p.title AS name, p.featured_price_cents,
            COUNT(e.id) FILTER (WHERE e.kind = 'impression') AS impressions,
            COUNT(DISTINCT e.page_view_id) FILTER (WHERE e.kind = 'click') AS unique_clicks,
            (SELECT COUNT(*) FROM leads l
              WHERE l.property_id = p.id AND l.created_at >= $1::date AND l.created_at < $2::date) AS leads
       FROM properties p
       LEFT JOIN events e
         ON e.subject_type = 'property' AND e.subject_id = p.id
        AND e.created_at >= $1::date AND e.created_at < $2::date
      WHERE p.featured_price_cents > 0
      GROUP BY p.id
      ORDER BY p.id`,
    [start, end]
  );

  const partners: PartnerReport[] = [
    ...sponsors.rows.map((r) => {
      const price = r.monthly_price_cents / 100;
      const impressions = Number(r.impressions);
      const uniqueClicks = Number(r.unique_clicks);
      return {
        type: 'sponsor' as const,
        id: r.id,
        name: r.name,
        placement: r.placement,
        monthlyPrice: price,
        impressions,
        uniqueClicks,
        ...rate(price, uniqueClicks, impressions),
      };
    }),
    ...listings.rows.map((r) => {
      const price = r.featured_price_cents / 100;
      const impressions = Number(r.impressions);
      const uniqueClicks = Number(r.unique_clicks);
      return {
        type: 'featured-listing' as const,
        id: r.id,
        name: r.name,
        placement: 'grid',
        monthlyPrice: price,
        impressions,
        uniqueClicks,
        leads: Number(r.leads),
        ...rate(price, uniqueClicks, impressions),
      };
    }),
  ];

  return { month, generatedAt: new Date().toISOString(), benchmarkCpc: BENCHMARK_CPC, partners };
}

const usd = (n: number) => `$${n.toFixed(2)}`;
const pct = (n: number | null) => (n === null ? '—' : `${(n * 100).toFixed(1)}%`);

const VERDICT: Record<PartnerReport['benchmark'], string> = {
  below: `cheaper than the ${usd(BENCHMARK_CPC.low)}–${usd(BENCHMARK_CPC.high)} paid-ad benchmark`,
  within: `within the ${usd(BENCHMARK_CPC.low)}–${usd(BENCHMARK_CPC.high)} paid-ad benchmark`,
  above: `above the ${usd(BENCHMARK_CPC.low)}–${usd(BENCHMARK_CPC.high)} paid-ad benchmark`,
  'no-clicks': 'no clicks recorded yet',
};

/** One partner's first-of-month report, ready to paste into an email. */
export function formatPartnerReport(report: MonthlyReport, p: PartnerReport): string {
  const lines = [
    `# ${p.name}: ${report.month} performance`,
    '',
    `Placement: ${p.type === 'sponsor' ? `${p.placement} sponsor` : 'Featured Property Spot'} · Monthly price: ${usd(p.monthlyPrice)}`,
    '',
    '| Metric | Value |',
    '|---|---|',
    `| Impressions (page views where your placement was on screen) | ${p.impressions.toLocaleString('en-US')} |`,
    `| Unique clicks | ${p.uniqueClicks.toLocaleString('en-US')} |`,
    `| Click-through rate | ${pct(p.ctr)} |`,
    `| Effective cost per click (eCPC) | ${p.eCpc === null ? '—' : usd(p.eCpc)} |`,
  ];
  if (p.leads !== undefined) lines.push(`| Direct inquiries sent to you | ${p.leads} |`);
  lines.push(
    '',
    `**eCPC verdict:** ${VERDICT[p.benchmark]}.`,
    '',
    '_Impressions count a placement once per page view when at least half of it is on screen for one second. ' +
      'Unique clicks count one click per page view. No cookies or personal data are used._'
  );
  return lines.join('\n') + '\n';
}
