import { randomBytes, timingSafeEqual } from 'node:crypto';
import cors from 'cors';
import express, { type NextFunction, type Request, type Response } from 'express';
import { rateLimit } from 'express-rate-limit';
import type { Pool } from 'pg';
import {
  MAX_FEATURED,
  NMLS_REQUIRED,
  isId,
  isUuid,
  parseAgentInput,
  parseEvents,
  parseFeatured,
  parseLead,
  parseMonth,
  parsePartnerPlan,
  parsePropertyInput,
  parseSponsorInput,
  parseSponsorUpdate,
} from './inputs';
import { toProperty, toPropertyDetail, toSponsor } from './mappers';
import { buildMonthlyReport } from './reports';
import { parsePropertyQuery } from './validation';

export interface AppOptions {
  pool: Pool;
  /** Bearer token for /api/admin. When unset, admin routes return 404. */
  adminToken?: string;
  /** Requests per minute per IP. Tests raise these. */
  limits?: { leads?: number; events?: number };
  /** Called when a lead is stored; stands in for emailing the agent. */
  deliverLead?: (lead: { id: string; agentId: string; to: string }) => void;
  trustProxy?: boolean | number;
}

/** The single launch territory; sponsors are sold per territory. */
export const TERRITORY = 'Los Angeles County';

type Handler = (req: Request, res: Response) => Promise<void>;
// Express 4 doesn't catch rejected promises; route them to the error handler.
const route = (fn: Handler) => (req: Request, res: Response, next: NextFunction) => {
  fn(req, res).catch(next);
};

const FEATURED_SQL = 'COALESCE(p.featured_until >= CURRENT_DATE, false)';

/**
 * Known automated traffic (crawlers, link unfurlers, headless audit browsers
 * such as Lighthouse). Partners pay on these numbers, so bot impressions and
 * clicks are never counted.
 */
const BOT_UA =
  /bot|crawl|spider|slurp|headless|lighthouse|pagespeed|facebookexternalhit|embedly|preview|curl|wget|python-requests|axios|node-fetch/i;
export const isBot = (req: Request) => {
  const ua = req.get('user-agent') ?? '';
  return ua === '' || BOT_UA.test(ua);
};

export function createApp({
  pool,
  adminToken,
  limits = {},
  deliverLead = ({ id, agentId }) => console.info(`[lead] #${id} delivered to agent ${agentId}`),
  trustProxy = false,
}: AppOptions) {
  const app = express();
  app.set('trust proxy', trustProxy);
  app.disable('x-powered-by');
  app.use(cors());
  app.use(express.json({ limit: '10kb' }));

  const limiter = (limit: number) =>
    rateLimit({ windowMs: 60_000, limit, standardHeaders: 'draft-8', legacyHeaders: false });

  // ------------------------------------------------------------ health

  app.get(
    '/health',
    route(async (_req, res) => {
      try {
        await pool.query('SELECT 1');
        res.json({ status: 'healthy', database: 'connected' });
      } catch {
        res.status(500).json({ status: 'unhealthy' });
      }
    })
  );

  // ------------------------------------------------------------ listings

  app.get(
    '/api/properties',
    route(async (req, res) => {
      const parsed = parsePropertyQuery(req.query);
      if (!parsed.ok) {
        res.status(400).json({ error: parsed.error });
        return;
      }
      const { minPrice, propertyType } = parsed.value;
      let query = `SELECT p.*, ${FEATURED_SQL} AS featured FROM properties p WHERE 1=1`;
      const values: unknown[] = [];
      if (minPrice !== undefined) {
        values.push(minPrice);
        query += ` AND p.price >= $${values.length}`;
      }
      if (propertyType) {
        values.push(propertyType);
        query += ` AND p.property_type = $${values.length}`;
      }
      // Featured Property Spot: paid listings that match the filters lead the grid.
      query += ' ORDER BY featured DESC, p.price DESC';
      const result = await pool.query(query, values);
      res.json(result.rows.map(toProperty));
    })
  );

  app.get(
    '/api/properties/:id',
    route(async (req, res) => {
      if (!isId(req.params.id)) {
        res.status(404).json({ error: 'Property not found' });
        return;
      }
      const result = await pool.query(
        `SELECT p.*, ${FEATURED_SQL} AS featured,
                a.full_name AS agent_full_name, a.brokerage AS agent_brokerage,
                a.phone AS agent_phone, a.license_number AS agent_license_number,
                a.partner_plan AS agent_partner_plan
           FROM properties p LEFT JOIN agents a ON a.id = p.agent_id
          WHERE p.id = $1`,
        [req.params.id]
      );
      if (result.rows.length === 0) {
        res.status(404).json({ error: 'Property not found' });
        return;
      }
      res.json(toPropertyDetail(result.rows[0]));
    })
  );

  // ------------------------------------------------------------ sponsors

  app.get(
    '/api/sponsors',
    route(async (req, res) => {
      const placement = req.query.placement ?? 'header';
      if (placement !== 'header' && placement !== 'detail') {
        res.status(400).json({ error: 'placement must be "header" or "detail"' });
        return;
      }
      const result = await pool.query(
        `SELECT * FROM sponsors WHERE status = 'active' AND placement = $1 AND territory = $2 LIMIT 1`,
        [placement, TERRITORY]
      );
      if (result.rows.length === 0) {
        res.status(404).json({ message: 'No sponsor available' });
        return;
      }
      res.json(toSponsor(result.rows[0]));
    })
  );

  /** Outreach Touch 2: a prospect's draft callout, shown only to whoever has the link. */
  app.get(
    '/api/sponsors/preview/:token',
    route(async (req, res) => {
      const token = req.params.token;
      if (!/^[a-z0-9-]{8,64}$/.test(token)) {
        res.status(404).json({ error: 'Preview not found' });
        return;
      }
      const result = await pool.query(
        `SELECT * FROM sponsors WHERE preview_token = $1 AND status IN ('preview', 'active')`,
        [token]
      );
      if (result.rows.length === 0) {
        res.status(404).json({ error: 'Preview not found' });
        return;
      }
      res.set('Cache-Control', 'no-store').json({ ...toSponsor(result.rows[0]), preview: true });
    })
  );

  /**
   * Sponsor CTA links go through here: count one click, then 302 to the
   * sponsor's stored URL. Only stored URLs are used, so this isn't an open
   * redirect. Previews and malformed page-view IDs redirect without counting.
   */
  app.get(
    '/api/go/sponsor/:id',
    route(async (req, res) => {
      if (!isId(req.params.id)) {
        res.status(404).json({ error: 'Sponsor not found' });
        return;
      }
      const result = await pool.query(
        'SELECT id, target_url, placement, status FROM sponsors WHERE id = $1',
        [req.params.id]
      );
      const sponsor = result.rows[0];
      if (!sponsor) {
        res.status(404).json({ error: 'Sponsor not found' });
        return;
      }
      if (sponsor.status === 'active' && isUuid(req.query.pv) && !isBot(req)) {
        await pool.query(
          `INSERT INTO events (kind, subject_type, subject_id, placement, page_view_id)
           VALUES ('click', 'sponsor', $1, $2, $3)`,
          [sponsor.id, sponsor.placement, req.query.pv]
        );
      }
      res.set('Cache-Control', 'no-store').redirect(302, sponsor.target_url);
    })
  );

  // ------------------------------------------------------------ tracking

  app.post(
    '/api/events',
    limiter(limits.events ?? 120),
    route(async (req, res) => {
      const parsed = parseEvents(req.body);
      if (!parsed.ok) {
        res.status(400).json({ error: parsed.error });
        return;
      }
      if (isBot(req)) {
        res.status(202).json({ accepted: 0 }); // acknowledged, not counted
        return;
      }
      let accepted = 0;
      for (const e of parsed.value) {
        // Only real, live subjects count (no preview sponsors, no unknown IDs).
        const r = await pool.query(
          `INSERT INTO events (kind, subject_type, subject_id, placement, page_view_id)
           SELECT $1::text, $2::text, $3::text, $4::text, $5::uuid
            WHERE ($2::text = 'property' AND EXISTS (SELECT 1 FROM properties WHERE id = $3::text))
               OR ($2::text = 'sponsor' AND EXISTS (SELECT 1 FROM sponsors WHERE id = $3::text AND status = 'active'))`,
          [e.kind, e.subjectType, e.subjectId, e.placement, e.pageViewId]
        );
        accepted += r.rowCount ?? 0;
      }
      res.status(202).json({ accepted });
    })
  );

  // ------------------------------------------------------------ leads

  app.post(
    '/api/leads',
    limiter(limits.leads ?? 5),
    route(async (req, res) => {
      const parsed = parseLead(req.body);
      if (!parsed.ok) {
        // Pretend success to bots so they don't retry with a different payload.
        if (parsed.spam) res.status(201).json({ ok: true });
        else res.status(400).json({ error: parsed.error });
        return;
      }
      const lead = parsed.value;
      const agent = await pool.query(
        `SELECT a.id, a.email, a.full_name, a.partner_plan
           FROM properties p JOIN agents a ON a.id = p.agent_id WHERE p.id = $1`,
        [lead.propertyId]
      );
      const row = agent.rows[0];
      if (!row || row.partner_plan !== 'profile') {
        res.status(404).json({ error: 'Direct contact is not available for this listing' });
        return;
      }
      const inserted = await pool.query(
        `INSERT INTO leads (property_id, agent_id, kind, name, email, phone, message, delivered_to)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id`,
        [lead.propertyId, row.id, lead.kind, lead.name, lead.email, lead.phone, lead.message, row.email]
      );
      const id = String(inserted.rows[0].id);
      deliverLead({ id, agentId: row.id, to: row.email });
      res.status(201).json({ ok: true, agentName: row.full_name });
    })
  );

  // ------------------------------------------------------------ admin

  const admin = express.Router();
  admin.use((req, res, next) => {
    if (!adminToken) {
      res.status(404).json({ error: 'Not found' });
      return;
    }
    const given = Buffer.from((req.get('authorization') ?? '').replace(/^Bearer /, ''));
    const expected = Buffer.from(adminToken);
    if (given.length !== expected.length || !timingSafeEqual(given, expected)) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    next();
  });

  /** Onboarding: add a sponsor as a shareable preview, or straight to active. */
  admin.post(
    '/sponsors',
    route(async (req, res) => {
      const parsed = parseSponsorInput(req.body);
      if (!parsed.ok) {
        res.status(400).json({ error: parsed.error });
        return;
      }
      const s = parsed.value;
      const id = `spon-${randomBytes(4).toString('hex')}`;
      const token = randomBytes(12).toString('hex');
      try {
        const result = await pool.query(
          `INSERT INTO sponsors (id, business_name, headline, cta_text, target_url, logo_url, logo_alt,
                                 placement, category, territory, status, preview_token, monthly_price_cents, nmls_id)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14) RETURNING *`,
          [id, s.businessName, s.headline, s.ctaText, s.targetUrl, s.logoUrl, s.logoAlt,
           s.placement, s.category, s.territory, s.status, token, s.monthlyPriceCents, s.nmlsId]
        );
        res.status(201).json({ ...toSponsor(result.rows[0]), previewToken: token, status: s.status });
      } catch (err) {
        if ((err as { code?: string }).code === '23505') {
          res.status(409).json({ error: `The ${s.placement} slot in ${s.territory} already has an active sponsor` });
          return;
        }
        throw err;
      }
    })
  );

  admin.patch(
    '/sponsors/:id',
    route(async (req, res) => {
      const parsed = parseSponsorUpdate(req.body);
      if (!parsed.ok || !isId(req.params.id)) {
        res.status(400).json({ error: parsed.ok ? 'Invalid sponsor id' : parsed.error });
        return;
      }
      const { status, nmlsId } = parsed.value;
      try {
        const result = await pool.query(
          `UPDATE sponsors
              SET status = COALESCE($1, status),
                  nmls_id = CASE WHEN $2::boolean THEN $3 ELSE nmls_id END
            WHERE id = $4 RETURNING *`,
          [status ?? null, nmlsId !== undefined, nmlsId ?? null, req.params.id]
        );
        if (result.rowCount === 0) {
          res.status(404).json({ error: 'Sponsor not found' });
          return;
        }
        res.json({ ...toSponsor(result.rows[0]), status: result.rows[0].status });
      } catch (err) {
        const code = (err as { code?: string }).code;
        if (code === '23505') {
          res.status(409).json({ error: 'That slot already has an active sponsor' });
          return;
        }
        if (code === '23514') {
          // sponsors_mortgage_needs_nmls
          res.status(400).json({ error: NMLS_REQUIRED });
          return;
        }
        throw err;
      }
    })
  );

  /** Agent intake: sell the Agent Profile seat without a migration. */
  admin.post(
    '/agents',
    route(async (req, res) => {
      const parsed = parseAgentInput(req.body);
      if (!parsed.ok) {
        res.status(400).json({ error: parsed.error });
        return;
      }
      const a = parsed.value;
      const id = `agent-${randomBytes(4).toString('hex')}`;
      await pool.query(
        `INSERT INTO agents (id, full_name, brokerage, email, phone, license_number, partner_plan)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [id, a.fullName, a.brokerage, a.email, a.phone, a.licenseNumber, a.partnerPlan]
      );
      // The agent's email stays private: it's only used to deliver leads.
      res.status(201).json({ id, fullName: a.fullName, brokerage: a.brokerage, partnerPlan: a.partnerPlan });
    })
  );

  admin.patch(
    '/agents/:id',
    route(async (req, res) => {
      const parsed = parsePartnerPlan(req.body);
      if (!parsed.ok || !isId(req.params.id)) {
        res.status(400).json({ error: parsed.ok ? 'Invalid agent id' : parsed.error });
        return;
      }
      const result = await pool.query(
        'UPDATE agents SET partner_plan = $1 WHERE id = $2 RETURNING id, full_name, partner_plan',
        [parsed.value, req.params.id]
      );
      if (result.rowCount === 0) {
        res.status(404).json({ error: 'Agent not found' });
        return;
      }
      const row = result.rows[0];
      res.json({ id: row.id, fullName: row.full_name, partnerPlan: row.partner_plan });
    })
  );

  /** Listing intake: add a realtor's listing (with their consent) so it can be featured. */
  admin.post(
    '/properties',
    route(async (req, res) => {
      const parsed = parsePropertyInput(req.body);
      if (!parsed.ok) {
        res.status(400).json({ error: parsed.error });
        return;
      }
      const p = parsed.value;
      const agent = await pool.query('SELECT 1 FROM agents WHERE id = $1', [p.agentId]);
      if (agent.rowCount === 0) {
        res.status(400).json({ error: `Unknown agentId ${p.agentId}: create the agent first` });
        return;
      }
      const id = `prop-${randomBytes(4).toString('hex')}`;
      const result = await pool.query(
        `INSERT INTO properties (id, title, street, city, state, zip_code, price, bedrooms, bathrooms,
                                 square_feet, image_url, image_alt, property_type, description, agent_id,
                                 agent_consent_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, now())
         RETURNING *, false AS featured`,
        [id, p.title, p.street, p.city, p.state, p.zipCode, p.price, p.bedrooms, p.bathrooms,
         p.squareFeet, p.imageUrl, p.imageAlt, p.propertyType, p.description, p.agentId]
      );
      res.status(201).json(toProperty(result.rows[0]));
    })
  );

  admin.put(
    '/properties/:id/featured',
    route(async (req, res) => {
      const parsed = parseFeatured(req.body);
      if (!parsed.ok || !isId(req.params.id)) {
        res.status(400).json({ error: parsed.ok ? 'Invalid property id' : parsed.error });
        return;
      }
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        // Serialize featured changes so two requests can't both take the last slot.
        await client.query('LOCK TABLE properties IN SHARE ROW EXCLUSIVE MODE');
        const others = await client.query(
          `SELECT COUNT(*)::int AS n FROM properties p WHERE ${FEATURED_SQL} AND p.id <> $1`,
          [req.params.id]
        );
        if (others.rows[0].n >= MAX_FEATURED) {
          await client.query('ROLLBACK');
          res.status(409).json({ error: `All ${MAX_FEATURED} featured spots are taken` });
          return;
        }
        const result = await client.query(
          `UPDATE properties SET featured_until = CURRENT_DATE + $1::int, featured_price_cents = $2
            WHERE id = $3 RETURNING featured_until`,
          [parsed.value.days, parsed.value.priceCents, req.params.id]
        );
        if (result.rowCount === 0) {
          await client.query('ROLLBACK');
          res.status(404).json({ error: 'Property not found' });
          return;
        }
        await client.query('COMMIT');
        res.json({ id: req.params.id, featuredUntil: result.rows[0].featured_until });
      } catch (err) {
        await client.query('ROLLBACK').catch(() => undefined);
        throw err;
      } finally {
        client.release();
      }
    })
  );

  admin.delete(
    '/properties/:id/featured',
    route(async (req, res) => {
      if (!isId(req.params.id)) {
        res.status(400).json({ error: 'Invalid property id' });
        return;
      }
      const result = await pool.query(
        'UPDATE properties SET featured_until = NULL, featured_price_cents = 0 WHERE id = $1',
        [req.params.id]
      );
      res.status(result.rowCount ? 204 : 404).end();
    })
  );

  admin.get(
    '/reports',
    route(async (req, res) => {
      const parsed = parseMonth(req.query.month);
      if (!parsed.ok) {
        res.status(400).json({ error: parsed.error });
        return;
      }
      res.json(await buildMonthlyReport(pool, parsed.value));
    })
  );

  app.use('/api/admin', admin);

  // ------------------------------------------------------------ errors

  app.use((_req: Request, res: Response) => {
    res.status(404).json({ error: 'Not found' });
  });

  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- Express needs 4 args here
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    // body-parser errors (malformed JSON, body too large) carry a 4xx status
    const status = (err as { status?: number }).status;
    if (status && status >= 400 && status < 500) {
      res.status(status).json({ error: status === 413 ? 'Request body too large' : 'Malformed request' });
      return;
    }
    console.error(err);
    res.status(500).json({ error: 'Internal server error' }); // don't leak DB details
  });

  return app;
}
