import request from 'supertest';
import type { Pool } from 'pg';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from './app';
import { runMigrations } from './migrate';
import { TEST_DATABASE_URL, resetDb, testPool } from './test/db';

const ADMIN = 'test-admin-token';
const PV1 = '0b6f5f4e-1c2d-4e3f-8a9b-0c1d2e3f4a5b';
const PV2 = '1c7a6b5d-2e3f-4a5b-9c8d-1e2f3a4b5c6d';
/** Tracking ignores bots, so tracking requests in these tests identify as a browser. */
const BROWSER = {
  'User-Agent':
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36',
};

describe.skipIf(!TEST_DATABASE_URL)('API (integration, real Postgres)', () => {
  let pool: Pool;
  let deliverLead: ReturnType<typeof vi.fn>;
  let app: ReturnType<typeof createApp>;
  const auth = { Authorization: `Bearer ${ADMIN}` };

  beforeAll(() => {
    pool = testPool();
  });
  afterAll(async () => {
    await pool.end();
  });
  beforeEach(async () => {
    await resetDb(pool);
    deliverLead = vi.fn();
    app = createApp({ pool, adminToken: ADMIN, deliverLead, limits: { leads: 1000, events: 1000 } });
  });

  const currentMonth = async () =>
    (await pool.query<{ m: string }>("SELECT to_char(now(), 'YYYY-MM') AS m")).rows[0].m;

  describe('migrations', () => {
    it('are idempotent', async () => {
      expect(await runMigrations(pool)).toEqual([]);
    });
  });

  describe('GET /api/properties', () => {
    it('puts featured listings first and flags them', async () => {
      const res = await request(app).get('/api/properties').expect(200);
      expect(res.body).toHaveLength(9);
      expect(res.body.slice(0, 2).map((p: { id: string }) => p.id)).toEqual(['prop-104', 'prop-108']);
      expect(res.body.slice(0, 2).every((p: { featured: boolean }) => p.featured)).toBe(true);
      expect(res.body.slice(2).some((p: { featured: boolean }) => p.featured)).toBe(false);
    });

    it('applies filters to featured listings too', async () => {
      const res = await request(app).get('/api/properties?minPrice=1000000').expect(200);
      expect(res.body[0].id).toBe('prop-104'); // featured and over $1M
      expect(res.body.map((p: { id: string }) => p.id)).not.toContain('prop-108'); // featured, $725k
    });

    it('stops featuring a listing once featured_until has passed', async () => {
      await pool.query("UPDATE properties SET featured_until = CURRENT_DATE - 1 WHERE id = 'prop-104'");
      const res = await request(app).get('/api/properties').expect(200);
      expect(res.body[0].id).toBe('prop-108');
      expect(res.body.find((p: { id: string }) => p.id === 'prop-104').featured).toBe(false);
    });

    it('still rejects invalid filters', async () => {
      await request(app).get('/api/properties?minPrice=-5').expect(400);
    });
  });

  describe('GET /api/properties/:id', () => {
    it('returns details with the public agent profile, never the agent email', async () => {
      const res = await request(app).get('/api/properties/prop-101').expect(200);
      expect(res.body).toMatchObject({
        id: 'prop-101',
        description: expect.any(String),
        agent: { fullName: 'Dana Whitfield', brokerage: 'Arroyo & Oak Realty', directContact: true },
      });
      expect(JSON.stringify(res.body)).not.toContain('@example.com');
    });

    it('marks agents without the profile seat as not directly contactable', async () => {
      const res = await request(app).get('/api/properties/prop-103').expect(200);
      expect(res.body.agent).toMatchObject({ fullName: 'Marcus Reyes', directContact: false });
    });

    it('404s unknown or malformed ids', async () => {
      await request(app).get('/api/properties/prop-999').expect(404);
      await request(app).get('/api/properties/DROP%20TABLE').expect(404);
    });
  });

  describe('sponsors', () => {
    it('serves the active sponsor for each placement', async () => {
      const header = await request(app).get('/api/sponsors').expect(200);
      expect(header.body).toMatchObject({ id: 'spon-01', placement: 'header', preview: false });
      const detail = await request(app).get('/api/sponsors?placement=detail').expect(200);
      expect(detail.body).toMatchObject({ id: 'spon-02', placement: 'detail', category: 'insurance' });
    });

    it('never serves a preview sponsor publicly', async () => {
      await pool.query("UPDATE sponsors SET status = 'paused' WHERE id = 'spon-01'");
      await request(app).get('/api/sponsors').expect(404); // spon-03 is a preview, not a fallback
    });

    it('serves a preview only by its token', async () => {
      const res = await request(app).get('/api/sponsors/preview/apex-la-demo-7f3k').expect(200);
      expect(res.body).toMatchObject({ businessName: 'Apex Lending Group', preview: true });
      expect(res.headers['cache-control']).toBe('no-store');
      await request(app).get('/api/sponsors/preview/wrong-token-123').expect(404);
    });

    it('rejects unknown placements', async () => {
      await request(app).get('/api/sponsors?placement=footer').expect(400);
    });
  });

  describe('GET /api/go/sponsor/:id (click tracking redirect)', () => {
    const clicks = async () =>
      (await pool.query("SELECT COUNT(*)::int AS n FROM events WHERE kind = 'click'")).rows[0].n;

    it('records the click and redirects to the stored UTM-tagged URL', async () => {
      const res = await request(app).get(`/api/go/sponsor/spon-01?pv=${PV1}`).set(BROWSER).expect(302);
      expect(res.headers.location).toContain('utm_source=neighborhood-homes');
      expect(await clicks()).toBe(1);
    });

    it('redirects previews and missing page-view ids without counting', async () => {
      await request(app).get(`/api/go/sponsor/spon-03?pv=${PV1}`).set(BROWSER).expect(302);
      await request(app).get('/api/go/sponsor/spon-01').set(BROWSER).expect(302);
      await request(app).get('/api/go/sponsor/spon-01?pv=not-a-uuid').set(BROWSER).expect(302);
      expect(await clicks()).toBe(0);
    });

    it.each([
      ['Lighthouse', 'Mozilla/5.0 (Linux; Android 11) AppleWebKit/537.36 Chrome-Lighthouse'],
      ['headless Chrome', 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 HeadlessChrome/156.0.0.0'],
      ['Googlebot', 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)'],
      ['curl', 'curl/8.7.1'],
      ['no user agent', ''],
    ])('does not count clicks from %s', async (_name, ua) => {
      await request(app).get(`/api/go/sponsor/spon-01?pv=${PV1}`).set('User-Agent', ua).expect(302);
      expect(await clicks()).toBe(0);
    });

    it('404s unknown sponsors instead of redirecting anywhere', async () => {
      await request(app).get('/api/go/sponsor/spon-nope').set(BROWSER).expect(404);
    });
  });

  describe('POST /api/events', () => {
    const ev = (over: Record<string, unknown> = {}) => ({
      kind: 'impression',
      subjectType: 'sponsor',
      subjectId: 'spon-01',
      placement: 'header',
      pageViewId: PV1,
      ...over,
    });

    it('acknowledges but does not store impressions from bots and audit browsers', async () => {
      const res = await request(app)
        .post('/api/events')
        .set('User-Agent', 'Mozilla/5.0 (X11; Linux x86_64) HeadlessChrome/156.0.0.0 Chrome-Lighthouse')
        .send({ events: [ev()] })
        .expect(202);
      expect(res.body).toEqual({ accepted: 0 });
      expect((await pool.query('SELECT COUNT(*)::int AS n FROM events')).rows[0].n).toBe(0);
    });

    it('stores impressions for live subjects only', async () => {
      const res = await request(app)
        .post('/api/events').set(BROWSER)
        .send({
          events: [
            ev(),
            ev({ subjectType: 'property', subjectId: 'prop-104', placement: 'grid' }),
            ev({ subjectId: 'spon-03' }), // preview: ignored
            ev({ subjectType: 'property', subjectId: 'prop-999', placement: 'grid' }), // unknown: ignored
          ],
        })
        .expect(202);
      expect(res.body).toEqual({ accepted: 2 });
    });

    it('accepts property clicks but not sponsor clicks (those go through the redirect)', async () => {
      await request(app)
        .post('/api/events').set(BROWSER)
        .send({ events: [ev({ kind: 'click', subjectType: 'property', subjectId: 'prop-104', placement: 'grid' })] })
        .expect(202);
      await request(app).post('/api/events').set(BROWSER).send({ events: [ev({ kind: 'click' })] }).expect(400);
    });

    it('validates shape, ids and batch size', async () => {
      await request(app).post('/api/events').set(BROWSER).send({}).expect(400);
      await request(app).post('/api/events').set(BROWSER).send({ events: [ev({ pageViewId: 'x' })] }).expect(400);
      await request(app).post('/api/events').set(BROWSER).send({ events: [ev({ subjectId: '../etc' })] }).expect(400);
      await request(app).post('/api/events').set(BROWSER).send({ events: Array(26).fill(ev()) }).expect(400);
    });
  });

  describe('POST /api/leads (direct to listing agent)', () => {
    const lead = (over: Record<string, unknown> = {}) => ({
      propertyId: 'prop-101',
      kind: 'tour',
      name: 'Test Buyer',
      email: 'buyer@example.com',
      phone: '(555) 010-0199',
      message: 'Could we see it Saturday morning?',
      ...over,
    });

    it('stores the lead and delivers it to the listing agent only', async () => {
      const res = await request(app).post('/api/leads').send(lead()).expect(201);
      expect(res.body).toEqual({ ok: true, agentName: 'Dana Whitfield' });
      expect(deliverLead).toHaveBeenCalledWith(
        expect.objectContaining({ agentId: 'agent-01', to: 'dana.whitfield@example.com' })
      );
      const rows = await pool.query('SELECT delivered_to, kind FROM leads');
      expect(rows.rows).toEqual([{ delivered_to: 'dana.whitfield@example.com', kind: 'tour' }]);
    });

    it('refuses listings whose agent has no Direct Contact seat', async () => {
      await request(app).post('/api/leads').send(lead({ propertyId: 'prop-103' })).expect(404);
      expect(deliverLead).not.toHaveBeenCalled();
    });

    it.each([
      [{ name: '' }, 'name'],
      [{ email: 'not-an-email' }, 'email'],
      [{ phone: 'call me' }, 'phone'],
      [{ message: 'x'.repeat(2001) }, 'message'],
      [{ kind: 'offer' }, 'kind'],
    ])('rejects invalid %j', async (over, field) => {
      const res = await request(app).post('/api/leads').send(lead(over)).expect(400);
      expect(res.body.error.toLowerCase()).toContain(field);
    });

    it('quietly drops honeypot submissions', async () => {
      await request(app).post('/api/leads').send(lead({ website: 'http://spam.example' })).expect(201);
      expect((await pool.query('SELECT COUNT(*)::int AS n FROM leads')).rows[0].n).toBe(0);
      expect(deliverLead).not.toHaveBeenCalled();
    });

    it('rate-limits per client', async () => {
      const limited = createApp({ pool, deliverLead, limits: { leads: 2 } });
      await request(limited).post('/api/leads').send(lead()).expect(201);
      await request(limited).post('/api/leads').send(lead()).expect(201);
      await request(limited).post('/api/leads').send(lead()).expect(429);
    });
  });

  describe('admin', () => {
    const newSponsor = (over: Record<string, unknown> = {}) => ({
      businessName: 'Sample Title Co',
      headline: 'Fast, friendly escrow across LA County.',
      ctaText: 'Open Escrow',
      targetUrl: 'https://example.com/title?utm_source=neighborhood-homes',
      logoUrl: 'https://example.com/logo.png',
      logoAlt: 'Sample Title Co logo',
      category: 'title',
      ...over,
    });

    it('is hidden when no token is configured and rejects wrong tokens', async () => {
      const noAdmin = createApp({ pool });
      await request(noAdmin).get('/api/admin/reports?month=2026-12').expect(404);
      await request(app).get('/api/admin/reports?month=2026-12').set('Authorization', 'Bearer nope').expect(401);
    });

    it('creates a sponsor as a preview with a shareable token', async () => {
      const res = await request(app).post('/api/admin/sponsors').set(auth).send(newSponsor()).expect(201);
      expect(res.body).toMatchObject({ status: 'preview', preview: true, previewToken: expect.any(String) });
      await request(app).get(`/api/sponsors/preview/${res.body.previewToken}`).expect(200);
    });

    it('enforces one active sponsor per placement and territory', async () => {
      await request(app).post('/api/admin/sponsors').set(auth).send(newSponsor({ status: 'active' })).expect(409);
      const draft = await request(app).post('/api/admin/sponsors').set(auth).send(newSponsor()).expect(201);
      await request(app).patch(`/api/admin/sponsors/${draft.body.id}`).set(auth).send({ status: 'active' }).expect(409);

      await request(app).patch('/api/admin/sponsors/spon-01').set(auth).send({ status: 'ended' }).expect(200);
      await request(app).patch(`/api/admin/sponsors/${draft.body.id}`).set(auth).send({ status: 'active' }).expect(200);
      const live = await request(app).get('/api/sponsors').expect(200);
      expect(live.body.businessName).toBe('Sample Title Co');
    });

    it('validates sponsor assets (65-character headline, http(s) target URL)', async () => {
      await request(app).post('/api/admin/sponsors').set(auth).send(newSponsor({ headline: 'x'.repeat(66) })).expect(400);
      await request(app).post('/api/admin/sponsors').set(auth).send(newSponsor({ targetUrl: 'javascript:alert(1)' })).expect(400);
    });

    it('caps featured spots at three', async () => {
      await request(app).put('/api/admin/properties/prop-101/featured').set(auth).send({ days: 30, priceCents: 9500 }).expect(200);
      await request(app).put('/api/admin/properties/prop-102/featured').set(auth).send({ days: 30 }).expect(409);
      // re-featuring an already featured listing (renewal) is allowed
      await request(app).put('/api/admin/properties/prop-104/featured').set(auth).send({ days: 60 }).expect(200);
      await request(app).delete('/api/admin/properties/prop-108/featured').set(auth).expect(204);
      await request(app).put('/api/admin/properties/prop-102/featured').set(auth).send({ days: 30 }).expect(200);
    });

    it('reports impressions, unique clicks, CTR and eCPC per partner', async () => {
      const month = await currentMonth();
      // 4 impressions, 2 unique clicks (PV1 clicked twice) on the $500/month header sponsor
      await request(app)
        .post('/api/events').set(BROWSER)
        .send({
          events: [PV1, PV2, PV1, PV2].map((pageViewId) => ({
            kind: 'impression', subjectType: 'sponsor', subjectId: 'spon-01', placement: 'header', pageViewId,
          })),
        })
        .expect(202);
      for (const pv of [PV1, PV1, PV2]) await request(app).get(`/api/go/sponsor/spon-01?pv=${pv}`).set(BROWSER).expect(302);
      await request(app)
        .post('/api/leads')
        .send({ propertyId: 'prop-104', kind: 'message', name: 'B', email: 'b@example.com', message: 'Hi' })
        .expect(201);

      const res = await request(app).get(`/api/admin/reports?month=${month}`).set(auth).expect(200);
      const header = res.body.partners.find((p: { id: string }) => p.id === 'spon-01');
      expect(header).toMatchObject({
        monthlyPrice: 500, impressions: 4, uniqueClicks: 2, ctr: 0.5, eCpc: 250, benchmark: 'above',
      });
      const featured = res.body.partners.find((p: { id: string }) => p.id === 'prop-104');
      expect(featured).toMatchObject({ type: 'featured-listing', monthlyPrice: 95, leads: 1, benchmark: 'no-clicks' });
      expect(res.body.partners.map((p: { id: string }) => p.id)).not.toContain('spon-03'); // previews excluded

      await request(app).get('/api/admin/reports?month=2026-13').set(auth).expect(400);
    });
  });

  describe('NMLS ID on mortgage sponsors (compliance)', () => {
    const mortgage = (over: Record<string, unknown> = {}) => ({
      businessName: 'Sample Lender',
      headline: 'Pre-approved in 24 hours.',
      ctaText: 'Get Pre-Approved',
      targetUrl: 'https://example.com/?utm_source=neighborhood-homes',
      logoUrl: '/sponsor-logos/apex-lending.svg',
      logoAlt: 'Sample Lender logo',
      category: 'mortgage',
      ...over,
    });

    it('is exposed on the public sponsor so the banner can show it', async () => {
      const res = await request(app).get('/api/sponsors').expect(200);
      expect(res.body.nmlsId).toBe('DEMO-0001');
    });

    it('allows a preview without one, but never a live mortgage ad without one', async () => {
      const draft = await request(app).post('/api/admin/sponsors').set(auth).send(mortgage()).expect(201);
      expect(draft.body.nmlsId).toBeNull();

      await request(app).patch('/api/admin/sponsors/spon-01').set(auth).send({ status: 'ended' }).expect(200);
      const blocked = await request(app)
        .patch(`/api/admin/sponsors/${draft.body.id}`).set(auth).send({ status: 'active' }).expect(400);
      expect(blocked.body.error).toMatch(/NMLS/);

      const live = await request(app)
        .patch(`/api/admin/sponsors/${draft.body.id}`).set(auth)
        .send({ status: 'active', nmlsId: '1234567' }).expect(200);
      expect(live.body).toMatchObject({ status: 'active', nmlsId: '1234567' });
    });

    it('rejects creating an active mortgage sponsor without one', async () => {
      await request(app).patch('/api/admin/sponsors/spon-01').set(auth).send({ status: 'ended' }).expect(200);
      const res = await request(app).post('/api/admin/sponsors').set(auth).send(mortgage({ status: 'active' })).expect(400);
      expect(res.body.error).toMatch(/NMLS/);
    });

    it('is also enforced by the database', async () => {
      await expect(pool.query("UPDATE sponsors SET nmls_id = NULL WHERE id = 'spon-01'")).rejects.toThrow(
        /sponsors_mortgage_needs_nmls/
      );
    });

    it('validates the format and needs at least one field to update', async () => {
      await request(app).patch('/api/admin/sponsors/spon-01').set(auth).send({ nmlsId: 'not valid!' }).expect(400);
      await request(app).patch('/api/admin/sponsors/spon-01').set(auth).send({}).expect(400);
    });
  });

  describe('listing and agent intake (the Luis Fairbanks role-play flow)', () => {
    const agentBody = {
      fullName: 'Luis Fairbanks',
      brokerage: 'Luis Fairbanks Homes',
      email: 'luis.fairbanks@luis-fairbanks-homes.example',
      phone: '(626) 555-0100',
      licenseNumber: 'DRE #DEMO-0107',
    };
    const listing = (agentId: string, over: Record<string, unknown> = {}) => ({
      agentConsent: true,
      agentId,
      title: 'North Mentor Craftsman',
      address: { street: '1187 North Mentor Avenue', city: 'Pasadena', state: 'CA', zipCode: '91104' },
      price: 1325000,
      bedrooms: 3,
      bathrooms: 2.5,
      squareFeet: 1980,
      imageUrl: 'https://images.unsplash.com/photo-1570129477492-45c003edd2be?auto=format&fit=crop&w=800&q=80',
      imageAlt: 'Two-story craftsman home with a covered porch',
      propertyType: 'single-family',
      ...over,
    });

    it('adds the agent and listing, features it, sells the Profile seat, and routes inquiries to him', async () => {
      const agent = await request(app).post('/api/admin/agents').set(auth).send(agentBody).expect(201);
      expect(agent.body).toMatchObject({ fullName: 'Luis Fairbanks', partnerPlan: 'none' });
      expect(JSON.stringify(agent.body)).not.toContain('@'); // agent email never returned

      const prop = await request(app).post('/api/admin/properties').set(auth).send(listing(agent.body.id)).expect(201);
      expect(prop.body).toMatchObject({ title: 'North Mentor Craftsman', featured: false, bathrooms: 2.5 });

      // 3rd and last featured spot (the free 30-day trial)
      await request(app).put(`/api/admin/properties/${prop.body.id}/featured`).set(auth).send({ days: 30 }).expect(200);
      const grid = await request(app).get('/api/properties').expect(200);
      expect(grid.body.slice(0, 3).map((p: { id: string }) => p.id)).toContain(prop.body.id);

      const lead = { propertyId: prop.body.id, kind: 'tour', name: 'B', email: 'b@example.com', message: 'Saturday?' };
      await request(app).post('/api/leads').send(lead).expect(404); // no Profile seat yet

      await request(app).patch(`/api/admin/agents/${agent.body.id}`).set(auth).send({ partnerPlan: 'profile' }).expect(200);
      await request(app).post('/api/leads').send(lead).expect(201);
      expect(deliverLead).toHaveBeenCalledWith(
        expect.objectContaining({ agentId: agent.body.id, to: 'luis.fairbanks@luis-fairbanks-homes.example' })
      );

      const detail = await request(app).get(`/api/properties/${prop.body.id}`).expect(200);
      expect(detail.body.agent).toMatchObject({ fullName: 'Luis Fairbanks', directContact: true, licenseNumber: 'DRE #DEMO-0107' });
    });

    it("refuses a listing without the agent's consent", async () => {
      const res = await request(app)
        .post('/api/admin/properties').set(auth).send(listing('agent-01', { agentConsent: undefined })).expect(400);
      expect(res.body.error).toMatch(/permission/);
    });

    it.each([
      [{ agentId: 'agent-nope' }, /Unknown agentId/],
      [{ imageUrl: 'https://evil.example/photo.jpg' }, /CSP/],
      [{ imageAlt: '' }, /imageAlt/],
      [{ bathrooms: 2.3 }, /bathrooms/],
      [{ address: { street: 'x', city: 'y', state: 'CA', zipCode: 'abc' } }, /ZIP/],
      [{ propertyType: 'castle' }, /propertyType/],
    ])('validates listing input %#', async (over, error) => {
      const res = await request(app).post('/api/admin/properties').set(auth).send(listing('agent-01', over)).expect(400);
      expect(res.body.error).toMatch(error);
    });

    it('validates agent input', async () => {
      await request(app).post('/api/admin/agents').set(auth).send({ ...agentBody, email: 'nope' }).expect(400);
      await request(app).post('/api/admin/agents').set(auth).send({ ...agentBody, licenseNumber: '' }).expect(400);
      await request(app).patch('/api/admin/agents/agent-01').set(auth).send({ partnerPlan: 'gold' }).expect(400);
      await request(app).patch('/api/admin/agents/agent-nope').set(auth).send({ partnerPlan: 'profile' }).expect(404);
    });

    it('requires the admin token', async () => {
      await request(app).post('/api/admin/agents').send(agentBody).expect(401);
      await request(app).post('/api/admin/properties').send(listing('agent-01')).expect(401);
    });
  });

  describe('security hardening', () => {
    const FRONTEND = 'http://localhost:3000';
    const EVIL = 'https://evil-hacker-site.com';

    it('sets protective headers and hides the framework (helmet)', async () => {
      const res = await request(app).get('/api/properties').expect(200);
      expect(res.headers['x-powered-by']).toBeUndefined();
      expect(res.headers['x-content-type-options']).toBe('nosniff');
      expect(res.headers['x-frame-options']).toBe('SAMEORIGIN');
      expect(res.headers['referrer-policy']).toBe('no-referrer');
      expect(res.headers['content-security-policy']).toBe("default-src 'none';frame-ancestors 'none'");
      expect(res.headers['strict-transport-security']).toBeDefined();
    });

    it('allows CORS only for the configured frontend origin', async () => {
      const strict = createApp({ pool, allowedOrigins: [FRONTEND] });
      const ok = await request(strict).get('/api/properties').set('Origin', FRONTEND).expect(200);
      expect(ok.headers['access-control-allow-origin']).toBe(FRONTEND);

      const evil = await request(strict).get('/api/properties').set('Origin', EVIL).expect(200);
      expect(evil.headers['access-control-allow-origin']).toBeUndefined();

      const preflight = await request(strict)
        .options('/api/leads')
        .set('Origin', EVIL)
        .set('Access-Control-Request-Method', 'POST');
      expect(preflight.headers['access-control-allow-origin']).toBeUndefined();

      // No wildcard, ever
      expect(ok.headers['access-control-allow-origin']).not.toBe('*');
    });

    it('rate-limits public listing reads per IP (anti-scraping)', async () => {
      const limited = createApp({ pool, limits: { publicReads: 3 } });
      for (let i = 0; i < 3; i++) await request(limited).get('/api/properties').expect(200);
      const blocked = await request(limited).get('/api/sponsors').expect(429); // shared budget
      expect(blocked.body.error).toMatch(/Too many requests/);
      await request(limited).get('/health').expect(200); // health checks are never limited
    });

    it('caps listings at 50 rows per request, featured first', async () => {
      await pool.query(`
        INSERT INTO properties (id, title, street, city, state, zip_code, price, bedrooms, bathrooms,
                                square_feet, image_url, image_alt, property_type)
        SELECT 'bulk-' || g, 'Bulk ' || g, g || ' Test St', 'Pasadena', 'CA', '91104', 500000 + g, 2, 1,
               1000, 'https://images.unsplash.com/x', 'x', 'condo'
          FROM generate_series(1, 60) AS g`);
      const res = await request(app).get('/api/properties').expect(200);
      expect(res.body).toHaveLength(50);
      expect(res.body[0].featured).toBe(true);
    });

    it('limits lead submissions to 5 per hour per IP by default', async () => {
      const defaults = createApp({ pool, deliverLead });
      const lead = { propertyId: 'prop-101', kind: 'message', name: 'B', email: 'b@example.com', message: 'Hi' };
      for (let i = 0; i < 5; i++) await request(defaults).post('/api/leads').send(lead).expect(201);
      const blocked = await request(defaults).post('/api/leads').send(lead).expect(429);
      expect(blocked.body.error).toMatch(/1 hour/);
    });

    it('locks out admin brute-force attempts, even with the right token afterwards', async () => {
      const guarded = createApp({ pool, adminToken: ADMIN, limits: { adminFailures: 2 } });
      const path = '/api/admin/reports?month=2026-12';
      await request(guarded).get(path).set('x-admin-api-key', 'guess-1').expect(401);
      await request(guarded).get(path).set('x-admin-api-key', 'guess-2').expect(401);
      await request(guarded).get(path).set('x-admin-api-key', ADMIN).expect(429);
    });

    it('accepts the x-admin-api-key header as well as Bearer', async () => {
      await request(app).get('/api/admin/reports?month=2026-12').set('x-admin-api-key', ADMIN).expect(200);
    });

    it('does not count successful admin requests toward the lockout', async () => {
      // If successes counted, the 3rd request would already be refused.
      const guarded = createApp({ pool, adminToken: ADMIN, limits: { adminFailures: 2 } });
      for (let i = 0; i < 6; i++) {
        await request(guarded).get('/api/admin/reports?month=2026-12').set(auth).expect(200);
      }
    });
  });

  describe('errors', () => {
    it('returns 400 for malformed JSON and 413 for oversized bodies', async () => {
      await request(app).post('/api/leads').set('Content-Type', 'application/json').send('{bad').expect(400);
      await request(app).post('/api/events').set(BROWSER).send({ events: [], pad: 'x'.repeat(20_000) }).expect(413);
    });

    it('does not leak database errors', async () => {
      await pool.query('DROP TABLE events');
      const res = await request(app)
        .post('/api/events').set(BROWSER)
        .send({ events: [{ kind: 'impression', subjectType: 'sponsor', subjectId: 'spon-01', placement: 'header', pageViewId: PV1 }] })
        .expect(500);
      expect(res.body).toEqual({ error: 'Internal server error' });
    });
  });
});
