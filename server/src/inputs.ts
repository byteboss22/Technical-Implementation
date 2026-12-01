// Validation for request bodies and params added by the Marketing Implementation.
// Every parser returns { ok: true, value } or { ok: false, error } and never throws.

export type Parsed<T> = { ok: true; value: T } | { ok: false; error: string };

const ok = <T>(value: T): Parsed<T> => ({ ok: true, value });
const fail = (error: string): Parsed<never> => ({ ok: false, error });

const ID_RE = /^[a-z0-9][a-z0-9-]{0,63}$/;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
// Deliberately simple: one @, a dot in the domain, no spaces.
const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/;

export const isId = (v: unknown): v is string => typeof v === 'string' && ID_RE.test(v);
export const isUuid = (v: unknown): v is string => typeof v === 'string' && UUID_RE.test(v);

function str(v: unknown, max: number): string | null {
  if (typeof v !== 'string') return null;
  const t = v.trim();
  return t.length > 0 && t.length <= max ? t : null;
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

// ---------------------------------------------------------------- leads

export interface LeadInput {
  propertyId: string;
  kind: 'tour' | 'message';
  name: string;
  email: string;
  phone: string | null;
  message: string;
}

/** `website` is a honeypot: humans never see it, bots tend to fill it in. */
export function parseLead(body: unknown): Parsed<LeadInput> & { spam?: boolean } {
  if (!isRecord(body)) return fail('Request body must be a JSON object');
  if (typeof body.website === 'string' && body.website.trim() !== '') {
    return { ...fail('Rejected'), spam: true };
  }
  if (!isId(body.propertyId)) return fail('propertyId is invalid');
  if (body.kind !== 'tour' && body.kind !== 'message') return fail('kind must be "tour" or "message"');
  const name = str(body.name, 120);
  if (!name) return fail('Enter your name');
  const email = str(body.email, 255);
  if (!email || !EMAIL_RE.test(email)) return fail('Enter a valid email address');
  let phone: string | null = null;
  if (body.phone !== undefined && body.phone !== null && body.phone !== '') {
    phone = str(body.phone, 40);
    if (!phone || !/^[0-9+().\-\s]{7,40}$/.test(phone)) return fail('Enter a valid phone number');
  }
  const message = str(body.message, 2000);
  if (!message) return fail('Enter a message (up to 2,000 characters)');
  return ok({ propertyId: body.propertyId, kind: body.kind, name, email, phone, message });
}

// ---------------------------------------------------------------- events

export interface EventInput {
  kind: 'impression' | 'click';
  subjectType: 'sponsor' | 'property';
  subjectId: string;
  placement: 'header' | 'detail' | 'grid';
  pageViewId: string;
}

export const MAX_EVENTS_PER_BATCH = 25;

export function parseEvents(body: unknown): Parsed<EventInput[]> {
  if (!isRecord(body) || !Array.isArray(body.events)) return fail('Body must be { events: [...] }');
  if (body.events.length === 0 || body.events.length > MAX_EVENTS_PER_BATCH) {
    return fail(`Send between 1 and ${MAX_EVENTS_PER_BATCH} events`);
  }
  const out: EventInput[] = [];
  for (const e of body.events) {
    if (!isRecord(e)) return fail('Each event must be an object');
    const { kind, subjectType, subjectId, placement, pageViewId } = e;
    if (kind !== 'impression' && kind !== 'click') return fail('event.kind is invalid');
    if (subjectType !== 'sponsor' && subjectType !== 'property') return fail('event.subjectType is invalid');
    // Sponsor clicks are only counted by the /api/go redirect, which can't be faked by a script.
    if (subjectType === 'sponsor' && kind === 'click') return fail('Sponsor clicks are tracked by redirect');
    if (!isId(subjectId)) return fail('event.subjectId is invalid');
    if (placement !== 'header' && placement !== 'detail' && placement !== 'grid') {
      return fail('event.placement is invalid');
    }
    if (!isUuid(pageViewId)) return fail('event.pageViewId must be a UUID');
    out.push({ kind, subjectType, subjectId, placement, pageViewId });
  }
  return ok(out);
}

// ---------------------------------------------------------------- admin

export const PLACEMENTS = ['header', 'detail'] as const;
export const CATEGORIES = ['mortgage', 'title', 'insurance', 'inspection'] as const;
/** Onboarding checklist: headline copy max 65 characters. */
export const MAX_HEADLINE = 65;

export interface SponsorInput {
  businessName: string;
  headline: string;
  ctaText: string;
  targetUrl: string;
  logoUrl: string;
  logoAlt: string;
  placement: (typeof PLACEMENTS)[number];
  category: (typeof CATEGORIES)[number];
  territory: string;
  status: 'preview' | 'active';
  monthlyPriceCents: number;
  nmlsId: string | null;
}

/** NMLS IDs are numeric; letters and dashes are allowed for clearly-fake demo IDs. */
const NMLS_RE = /^[A-Za-z0-9-]{1,20}$/;
export const NMLS_REQUIRED =
  'Mortgage sponsors need an NMLS ID (nmlsId) before going live: mortgage ads must show it';

function parseNmls(v: unknown): Parsed<string | null> {
  if (v === undefined || v === null || v === '') return ok(null);
  if (typeof v !== 'string' || !NMLS_RE.test(v.trim())) {
    return fail('nmlsId must be 1–20 letters, digits or dashes');
  }
  return ok(v.trim());
}

function isHttpUrl(v: string): boolean {
  try {
    const u = new URL(v);
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch {
    return false;
  }
}

export function parseSponsorInput(body: unknown): Parsed<SponsorInput> {
  if (!isRecord(body)) return fail('Request body must be a JSON object');
  const businessName = str(body.businessName, 255);
  if (!businessName) return fail('businessName is required');
  const headline = str(body.headline, MAX_HEADLINE);
  if (!headline) return fail(`headline is required (max ${MAX_HEADLINE} characters)`);
  const ctaText = str(body.ctaText, 30);
  if (!ctaText) return fail('ctaText is required (max 30 characters)');
  const targetUrl = str(body.targetUrl, 2000);
  if (!targetUrl || !isHttpUrl(targetUrl)) return fail('targetUrl must be an http(s) URL');
  const logoUrl = str(body.logoUrl, 2000);
  // Same-origin path (/sponsor-logos/x.svg) or https URL
  if (!logoUrl || !(/^\/[\w./-]+$/.test(logoUrl) || logoUrl.startsWith('https://'))) {
    return fail('logoUrl must be an https URL or a /path on this site');
  }
  const logoAlt = str(body.logoAlt, 255);
  if (!logoAlt) return fail('logoAlt is required');
  const placement = body.placement ?? 'header';
  if (!(PLACEMENTS as readonly unknown[]).includes(placement)) return fail('placement is invalid');
  const category = body.category ?? 'mortgage';
  if (!(CATEGORIES as readonly unknown[]).includes(category)) return fail('category is invalid');
  const territory = str(body.territory ?? 'Los Angeles County', 100);
  if (!territory) return fail('territory is invalid');
  const status = body.status ?? 'preview';
  if (status !== 'preview' && status !== 'active') return fail('status must be "preview" or "active"');
  const monthlyPriceCents = body.monthlyPriceCents ?? 0;
  if (!Number.isInteger(monthlyPriceCents) || (monthlyPriceCents as number) < 0) {
    return fail('monthlyPriceCents must be a non-negative integer');
  }
  const nmls = parseNmls(body.nmlsId);
  if (!nmls.ok) return nmls;
  // Previews may be built before the ID is collected; going live may not.
  if (category === 'mortgage' && status === 'active' && !nmls.value) return fail(NMLS_REQUIRED);
  return ok({
    nmlsId: nmls.value,
    businessName,
    headline,
    ctaText,
    targetUrl,
    logoUrl,
    logoAlt,
    placement: placement as SponsorInput['placement'],
    category: category as SponsorInput['category'],
    territory,
    status,
    monthlyPriceCents: monthlyPriceCents as number,
  });
}

export const SPONSOR_STATUSES = ['preview', 'active', 'paused', 'ended'] as const;

export interface SponsorUpdate {
  status?: (typeof SPONSOR_STATUSES)[number];
  /** undefined = unchanged */
  nmlsId?: string | null;
}

/** PATCH /api/admin/sponsors/:id — change status and/or NMLS ID. */
export function parseSponsorUpdate(body: unknown): Parsed<SponsorUpdate> {
  if (!isRecord(body)) return fail('Request body must be a JSON object');
  const update: SponsorUpdate = {};
  if (body.status !== undefined) {
    if (!(SPONSOR_STATUSES as readonly unknown[]).includes(body.status)) {
      return fail(`status must be one of: ${SPONSOR_STATUSES.join(', ')}`);
    }
    update.status = body.status as SponsorUpdate['status'];
  }
  if (body.nmlsId !== undefined) {
    const nmls = parseNmls(body.nmlsId);
    if (!nmls.ok) return nmls;
    update.nmlsId = nmls.value;
  }
  if (update.status === undefined && update.nmlsId === undefined) {
    return fail('Send status and/or nmlsId');
  }
  return ok(update);
}

// ---------------------------------------------------------------- intake


export const PARTNER_PLANS = ['none', 'profile'] as const;

export interface AgentInput {
  fullName: string;
  brokerage: string;
  email: string;
  phone: string;
  licenseNumber: string;
  partnerPlan: (typeof PARTNER_PLANS)[number];
}

export function parseAgentInput(body: unknown): Parsed<AgentInput> {
  if (!isRecord(body)) return fail('Request body must be a JSON object');
  const fullName = str(body.fullName, 255);
  if (!fullName) return fail('fullName is required');
  const brokerage = str(body.brokerage, 255);
  if (!brokerage) return fail('brokerage is required');
  const email = str(body.email, 255);
  if (!email || !EMAIL_RE.test(email)) return fail('email must be a valid address (inquiries are delivered here)');
  const phone = str(body.phone, 40);
  if (!phone || !/^[0-9+().\-\s]{7,40}$/.test(phone)) return fail('phone is invalid');
  // California DRE license number, shown on listing pages
  const licenseNumber = str(body.licenseNumber, 40);
  if (!licenseNumber) return fail('licenseNumber (DRE #) is required');
  const partnerPlan = body.partnerPlan ?? 'none';
  if (!(PARTNER_PLANS as readonly unknown[]).includes(partnerPlan)) {
    return fail(`partnerPlan must be one of: ${PARTNER_PLANS.join(', ')}`);
  }
  return ok({ fullName, brokerage, email, phone, licenseNumber, partnerPlan: partnerPlan as AgentInput['partnerPlan'] });
}

export function parsePartnerPlan(body: unknown): Parsed<AgentInput['partnerPlan']> {
  if (!isRecord(body) || !(PARTNER_PLANS as readonly unknown[]).includes(body.partnerPlan)) {
    return fail(`partnerPlan must be one of: ${PARTNER_PLANS.join(', ')}`);
  }
  return ok(body.partnerPlan as AgentInput['partnerPlan']);
}

export const PROPERTY_TYPES_INTAKE = ['single-family', 'condo', 'townhouse'] as const;

/**
 * Listing photos must come from a host the site's Content-Security-Policy
 * allows (client/nginx.conf img-src), or the image won't render.
 */
export const ALLOWED_IMAGE = /^(https:\/\/images\.unsplash\.com\/|\/listing-photos\/)[\w./?=&%-]+$/;

export interface PropertyInput {
  agentId: string;
  title: string;
  street: string;
  city: string;
  state: string;
  zipCode: string;
  price: number;
  bedrooms: number;
  bathrooms: number;
  squareFeet: number;
  imageUrl: string;
  imageAlt: string;
  propertyType: (typeof PROPERTY_TYPES_INTAKE)[number];
  description: string | null;
}

const intIn = (v: unknown, lo: number, hi: number) =>
  Number.isInteger(v) && (v as number) >= lo && (v as number) <= hi;

export function parsePropertyInput(body: unknown): Parsed<PropertyInput> {
  if (!isRecord(body)) return fail('Request body must be a JSON object');
  // Sequence B rule, enforced: nothing is listed without the listing agent's yes.
  if (body.agentConsent !== true) {
    return fail('agentConsent must be true: list a property only with the listing agent\'s written permission');
  }
  if (!isId(body.agentId)) return fail('agentId is required');
  const title = str(body.title, 255);
  if (!title) return fail('title is required');
  const address = isRecord(body.address) ? body.address : {};
  const street = str(address.street, 255);
  const city = str(address.city, 100);
  const state = str(address.state, 50);
  const zipCode = str(address.zipCode, 20);
  if (!street || !city || !state || !zipCode) return fail('address needs street, city, state and zipCode');
  if (!/^\d{5}(-\d{4})?$/.test(zipCode)) return fail('address.zipCode must be a US ZIP code');
  if (!intIn(body.price, 1, 2_000_000_000)) return fail('price must be a whole number of dollars');
  if (!intIn(body.bedrooms, 0, 50)) return fail('bedrooms must be a whole number from 0 to 50');
  const bathrooms = body.bathrooms;
  if (typeof bathrooms !== 'number' || bathrooms < 0 || bathrooms > 50 || (bathrooms * 2) % 1 !== 0) {
    return fail('bathrooms must be a number from 0 to 50 in steps of 0.5');
  }
  if (!intIn(body.squareFeet, 1, 1_000_000)) return fail('squareFeet must be a whole number');
  const imageUrl = str(body.imageUrl, 2000);
  if (!imageUrl || !ALLOWED_IMAGE.test(imageUrl)) {
    return fail('imageUrl must be on images.unsplash.com or under /listing-photos/ (allowed by the site CSP)');
  }
  const imageAlt = str(body.imageAlt, 500);
  if (!imageAlt) return fail('imageAlt is required: describe the photo for screen-reader users');
  const propertyType = body.propertyType;
  if (!(PROPERTY_TYPES_INTAKE as readonly unknown[]).includes(propertyType)) {
    return fail(`propertyType must be one of: ${PROPERTY_TYPES_INTAKE.join(', ')}`);
  }
  let description: string | null = null;
  if (body.description !== undefined && body.description !== null && body.description !== '') {
    description = str(body.description, 2000);
    if (!description) return fail('description must be up to 2,000 characters');
  }
  return ok({
    agentId: body.agentId,
    title,
    street,
    city,
    state,
    zipCode,
    price: body.price as number,
    bedrooms: body.bedrooms as number,
    bathrooms,
    squareFeet: body.squareFeet as number,
    imageUrl,
    imageAlt,
    propertyType: propertyType as PropertyInput['propertyType'],
    description,
  });
}

/** Featured Property Spot: guaranteed top-three, so at most 3 at once. */
export const MAX_FEATURED = 3;

export function parseFeatured(body: unknown): Parsed<{ days: number; priceCents: number }> {
  if (!isRecord(body)) return fail('Request body must be a JSON object');
  const days = body.days ?? 30;
  if (!Number.isInteger(days) || (days as number) < 1 || (days as number) > 366) {
    return fail('days must be an integer from 1 to 366');
  }
  const priceCents = body.priceCents ?? 0;
  if (!Number.isInteger(priceCents) || (priceCents as number) < 0) {
    return fail('priceCents must be a non-negative integer');
  }
  return ok({ days: days as number, priceCents: priceCents as number });
}

/** "YYYY-MM" → first day of that month and of the next, as YYYY-MM-DD. */
export function parseMonth(v: unknown): Parsed<{ month: string; start: string; end: string }> {
  if (typeof v !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])$/.test(v)) {
    return fail('month must look like 2026-12');
  }
  const [y, m] = v.split('-').map(Number);
  const pad = (n: number) => String(n).padStart(2, '0');
  const next = m === 12 ? `${y + 1}-01` : `${y}-${pad(m + 1)}`;
  return ok({ month: v, start: `${v}-01`, end: `${next}-01` });
}
