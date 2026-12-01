#!/usr/bin/env node
// Generates marketing/crm/prospects.csv: 100 FICTIONAL launch-market prospects
// (50 realtors, 50 sponsors). Deterministic, so re-running gives the same file.
//
//   node marketing/tools/generate-prospects.mjs
//
// Fictional by construction:
// - emails use the reserved .example TLD (RFC 2606), so nothing can be delivered
// - phones use 555-0100..0199, the range reserved for fiction in every NANP area code
// - names and companies are invented; any match with a real person or business is coincidental
// Partners that already exist in the app's demo data (server/db/migrations/003_seed_demo.sql)
// are included with statuses that match the database.
//
// Outreach results are NOT edited into the CSV by hand: they live in
// crm/outreach-updates.json ({ "P056": { "status": "Engaged", ... } }) and are
// applied on top of the generated rows, so regenerating never loses them.

import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const OUT = fileURLToPath(new URL('../crm/prospects.csv', import.meta.url));
const UPDATES = fileURLToPath(new URL('../crm/outreach-updates.json', import.meta.url));

// Small seeded PRNG (mulberry32) for repeatable output
let seed = 20261201;
const rand = () => {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const pick = (arr) => arr[Math.floor(rand() * arr.length)];
const int = (lo, hi) => lo + Math.floor(rand() * (hi - lo + 1));

const FIRST = [
  'Alicia', 'Ben', 'Carmen', 'Derek', 'Elena', 'Farid', 'Grace', 'Hector', 'Irene', 'Jamal',
  'Keiko', 'Luis', 'Maya', 'Nolan', 'Olivia', 'Pavel', 'Quinn', 'Rosa', 'Samir', 'Tessa',
  'Umar', 'Vera', 'Wes', 'Ximena', 'Yusuf', 'Zoe', 'Adrian', 'Bianca', 'Caleb', 'Dalia',
  'Ethan', 'Fiona', 'Gabriel', 'Hana', 'Isaac', 'Julia', 'Kofi', 'Lena', 'Mateo', 'Nadia',
  'Owen', 'Priyanka', 'Rafael', 'Sofia', 'Theo', 'Uma', 'Victor', 'Willa', 'Yara', 'Zane',
];
const LAST = [
  'Abernathy', 'Barragan', 'Castellanos', 'Delacroix', 'Ekwueme', 'Fairbanks', 'Galindo',
  'Hargrove', 'Ishikawa', 'Jovanovic', 'Kowalczyk', 'Lindqvist', 'Mbeki', 'Nakashima',
  'Okonkwo', 'Petrossian', 'Quintero', 'Rasmussen', 'Sarkissian', 'Thibodeaux', 'Underhill',
  'Valdivia', 'Whitcombe', 'Yamaguchi', 'Zelenko', 'Arceneaux', 'Bellweather', 'Cormier',
  'Dunleavy', 'Estrada-Lowe', 'Fenwick', 'Grayhaven', 'Holloway', 'Iverson', 'Jessup',
  'Kincaid', 'Lockwood', 'Marchetti', 'Northcutt', 'Oyelaran', 'Prescott', 'Quayle',
  'Redfern', 'Stavros', 'Tolliver', 'Uribe', 'Vandermeer', 'Westbrook', 'Yarborough', 'Zimmer',
];

const AREA = { Pasadena: '626', Altadena: '626', 'South Pasadena': '626', 'San Marino': '626',
  'Sierra Madre': '626', Arcadia: '626', Monrovia: '626', 'Eagle Rock': '323', 'Highland Park': '323',
  'Silver Lake': '323', 'Los Feliz': '323', 'Echo Park': '213', 'Downtown LA': '213',
  Glendale: '818', Burbank: '818', 'La Cañada Flintridge': '818', 'Belmont Shore': '562',
  'Bixby Knolls': '562', 'Long Beach': '562', 'County-wide': '213', 'San Gabriel Valley': '626' };
const NEIGHBORHOODS = Object.keys(AREA).filter((n) => !['County-wide', 'San Gabriel Valley', 'Long Beach'].includes(n));

const BROKERAGES = [
  'Foothill Lane Realty', 'Colorado Street Partners', 'Bungalow Row Homes', 'Linda Vista Realty Group',
  'Rose City Brokers', 'Arroyo Crest Properties', 'Sycamore & Vine Realty', 'Mount Lowe Realty',
  'Granada Shore Homes', 'Hillcrest Boutique Realty', 'Eastside Hearth Properties', 'Canyon Gate Realty',
  'Bixby Lane Realtors', 'Echo Ridge Homes', 'Lakeview Terrace Realty', 'Orange Grove Realty Co.',
  'Kenneth Road Properties', 'Monterey Hills Realty', 'Glenoaks Home Group', 'Belmont Pier Realty',
];
const SOLO = '(solo agent)';

const LENDERS = [
  'Apex Lending Group', 'Mission Hills Home Loans', 'Crestview Mortgage Partners', 'Sunline Home Lending',
  'Arroyo Valley Mortgage', 'Harborview Lending', 'Redwood Arch Mortgage', 'Golden Hour Home Loans',
  'Summit Ridge Lending', 'Foothill Crest Mortgage', 'Lantern Bay Mortgage',
  'Westgate Home Finance', 'Bluebird Mortgage Co.', 'Canyon Light Lending', 'Northstar Home Loans West',
];
const TITLE = ['Arroyo Seco Title & Escrow', 'Crown Oak Escrow', 'Pierline Title Services', 'Granite Key Escrow',
  'Silver Lake Escrow Co.', 'Rosewood Title Partners'];
const INSPECT = ['TrueLevel Home Inspections', 'Keystone Property Inspect', 'Clear Path Inspection Co.',
  'Brightline Home Inspectors', 'Sound Frame Inspections', 'Hearthstone Inspection Services'];
const INSURE = ['Foothill Shield Home Insurance', 'Harbor Gate Insurance Agency', 'Oak Shelter Insurance',
  'Coastline Cover Agency', 'Ridgecrest Home Insurance', 'Valley Keystone Insurance'];

const slug = (s) => s.toLowerCase().replace(/\(.*?\)/g, '').replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

let phoneSuffix = 100; // 555-0100 .. 555-0199, one per prospect
const phone = (area) => `(${area}) 555-${String(phoneSuffix++).padStart(4, '0')}`;

const usedNames = new Set();
function personName() {
  for (;;) {
    const n = `${pick(FIRST)} ${pick(LAST)}`;
    if (!usedNames.has(n)) {
      usedNames.add(n);
      return n;
    }
  }
}
const email = (name, company) =>
  `${slug(name.split(' ')[0])}.${slug(name.split(' ').slice(1).join(' '))}@${company === SOLO ? `${slug(name)}-homes` : slug(company)}.example`;

const rows = [];
const add = (r) => rows.push({ id: `P${String(rows.length + 1).padStart(3, '0')}`, ...r });

// ---- Existing demo partners (match the app's database) --------------------
add({ company: 'Arroyo & Oak Realty', contact: 'Dana Whitfield', role: 'Listing Agent / Broker-Owner', category: 'Realtor (Boutique)',
  email: 'dana.whitfield@arroyo-and-oak-realty.example', phone: '(626) 555-0198', neighborhood: 'Pasadena / Altadena', listings: 9,
  source: 'Pasadena-Foothills AOR roster (simulated)', tierFit: 'Agent Profile + Featured', status: 'Won', stage: 'Live',
  lastTouch: '2026-11-20', next: 'Send December report on 2027-01-01', notes: 'Profile seat live (agent-01); featured trial on prop-104 (Altadena Timber-Frame Retreat).' });
add({ company: 'Eastside Modern Homes', contact: 'Priya Raman', role: 'Listing Agent', category: 'Realtor (Boutique)',
  email: 'priya.raman@eastside-modern-homes.example', phone: '(323) 555-0197', neighborhood: 'Eagle Rock / Silver Lake', listings: 7,
  source: 'CRMLS active-listing search (simulated)', tierFit: 'Agent Profile + Featured', status: 'Won', stage: 'Live',
  lastTouch: '2026-11-22', next: 'Send December report on 2027-01-01', notes: 'Profile seat live (agent-03); featured trial on prop-108 (Sunlit Eagle Rock Townhouse).' });
add({ company: 'Harbor Light Properties', contact: 'Marcus Reyes', role: 'Listing Agent', category: 'Realtor (Boutique)',
  email: 'marcus.reyes@harbor-light-properties.example', phone: '(562) 555-0196', neighborhood: 'Long Beach (Belmont Shore / Bixby Knolls)', listings: 6,
  source: 'CRMLS active-listing search (simulated)', tierFit: 'Featured Property Spot', status: 'Engaged', stage: 'Value Demo (Day 5)',
  lastTouch: '2026-11-28', next: 'Offer free featured trial for 256 Granada Ave', notes: 'Two listings on the site (prop-103, prop-105); no paid seat yet.' });
add({ company: 'Pacific Coast Mortgage', contact: 'Renee Oduya', role: 'Branch Manager', category: 'Mortgage Originator',
  email: 'renee.oduya@pacific-coast-mortgage.example', phone: '(213) 555-0195', neighborhood: 'County-wide', listings: '',
  source: 'Tutorial founding sponsor', tierFit: 'Header Showcase', status: 'Won', stage: 'Live',
  lastTouch: '2026-11-15', next: 'Quarterly review in February', notes: 'Header Showcase live (spon-01), $500/mo. Collect NMLS ID for banner (product gap).' });
add({ company: 'Foothill Shield Home Insurance', contact: 'Tomas Ferreira', role: 'Agency Owner', category: 'Home Insurance',
  email: 'tomas.ferreira@foothill-shield-home-insurance.example', phone: '(626) 555-0194', neighborhood: 'County-wide', listings: '',
  source: 'Pasadena Chamber directory (simulated)', tierFit: 'Property Detail Exclusive', status: 'Won', stage: 'Live',
  lastTouch: '2026-11-18', next: 'Send December report on 2027-01-01', notes: 'Property Detail Exclusive live (spon-02), $300/mo.' });
add({ company: 'Apex Lending Group', contact: 'Jordan Pike', role: 'Senior Loan Officer', category: 'Mortgage Originator',
  email: 'jordan.pike@apex-lending-group.example', phone: '(818) 555-0193', neighborhood: 'County-wide', listings: '',
  source: 'NMLS Consumer Access (simulated)', tierFit: 'Header Showcase (waitlist)', status: 'In Review', stage: 'Demo Scheduled',
  lastTouch: '2026-11-29', next: 'Demo: show preview link apex-la-demo-7f3k', notes: 'Preview sponsor spon-03 created. Header slot is taken by Pacific Coast; offer the waitlist or a zip-code slot.' });
usedNames.add('Dana Whitfield').add('Priya Raman').add('Marcus Reyes').add('Renee Oduya').add('Tomas Ferreira').add('Jordan Pike');

// ---- 47 more realtors: solo and boutique, 5–14 active listings -------------
for (let i = 0; rows.filter((r) => r.category.startsWith('Realtor')).length < 50; i++) {
  const hood = NEIGHBORHOODS[i % NEIGHBORHOODS.length];
  const solo = rand() < 0.35;
  const company = solo ? SOLO : pick(BROKERAGES);
  const name = personName();
  const listings = int(5, 14);
  add({
    company: solo ? `${name} Homes ${SOLO}` : company,
    contact: name,
    role: pick(['Listing Agent', 'Listing Agent', 'Broker-Owner', "Listing & Buyer's Agent"]),
    category: solo ? 'Realtor (Solo)' : 'Realtor (Boutique)',
    email: email(name, company),
    phone: phone(AREA[hood]),
    neighborhood: hood,
    listings,
    source: pick(['CRMLS active-listing search (simulated)', 'Pasadena-Foothills AOR roster (simulated)', 'Brokerage website roster (simulated)']),
    tierFit: listings >= 9 ? 'Agent Profile + Featured' : 'Featured Property Spot',
    status: 'Prospect',
    stage: 'Not contacted',
    lastTouch: '',
    next: 'Sequence B, Touch 1 (reference their newest listing)',
    notes: '',
  });
}

// ---- 44 more sponsors: lenders, title/escrow, inspection, insurance --------
const sponsorPlan = [
  ...LENDERS.slice(1).map((c) => ['Mortgage Originator', c]),
  ...TITLE.map((c) => ['Title & Escrow', c]),
  ...INSPECT.map((c) => ['Home Inspection', c]),
  ...INSURE.slice(1).map((c) => ['Home Insurance', c]),
];
const ROLES = {
  'Mortgage Originator': ['Branch Manager', 'Senior Loan Officer', 'Senior Loan Officer', 'Producing Branch Manager'],
  'Title & Escrow': ['Escrow Officer', 'Title Sales Representative'],
  'Home Inspection': ['Owner / Lead Inspector'],
  'Home Insurance': ['Agency Owner', 'Agency Principal'],
};
const SOURCES = {
  'Mortgage Originator': ['NMLS Consumer Access (simulated)', 'LinkedIn search: "Branch Manager" LA County (simulated)'],
  'Title & Escrow': ['LA REIA member list (simulated)', 'Pasadena Chamber directory (simulated)'],
  'Home Inspection': ['LA REIA member list (simulated)', 'Pasadena Chamber directory (simulated)'],
  'Home Insurance': ['Pasadena Chamber directory (simulated)', 'LinkedIn search (simulated)'],
};
let s = 0;
while (rows.filter((r) => !r.category.startsWith('Realtor')).length < 50) {
  const [category, baseCompany] = sponsorPlan[s % sponsorPlan.length];
  // Larger lenders get a second loan officer at a branch; the branch city is their area
  const branch = s >= sponsorPlan.length ? pick(['Glendale', 'Pasadena', 'Long Beach']) : null;
  const company = branch ? `${baseCompany} (${branch} branch)` : baseCompany;
  s++;
  const name = personName();
  const region = branch ?? pick(['County-wide', 'San Gabriel Valley', 'Pasadena', 'Glendale', 'Long Beach']);
  add({
    company,
    contact: name,
    role: pick(ROLES[category]),
    category,
    email: email(name, baseCompany),
    phone: phone(AREA[region] ?? '213'),
    neighborhood: region,
    listings: '',
    source: pick(SOURCES[category]),
    tierFit: category === 'Mortgage Originator' ? 'Header Showcase (waitlist) / zip-code slot' : 'Property Detail Exclusive (waitlist) / Newsletter waitlist',
    status: 'Prospect',
    stage: 'Not contacted',
    lastTouch: '',
    next: 'Sequence A, Touch 1',
    notes: '',
  });
}

// ---- Outreach results (applied on top) -------------------------------------
let updates = {};
try {
  updates = JSON.parse(readFileSync(UPDATES, 'utf8'));
} catch (err) {
  if (err.code !== 'ENOENT') throw err;
}
const ALLOWED = new Set(['status', 'stage', 'lastTouch', 'next', 'notes']);
for (const [id, patch] of Object.entries(updates)) {
  if (id.startsWith('_')) continue; // comments
  const row = rows.find((r) => r.id === id);
  if (!row) throw new Error(`outreach-updates.json: unknown prospect ${id}`);
  for (const key of Object.keys(patch)) {
    if (!ALLOWED.has(key)) throw new Error(`outreach-updates.json: ${id}.${key} is not an updatable field`);
  }
  Object.assign(row, patch);
}

// ---- CSV -------------------------------------------------------------------
const COLUMNS = [
  ['id', 'ID'], ['company', 'Company / Name'], ['contact', 'Contact Name'], ['role', 'Role'],
  ['category', 'Category'], ['email', 'Direct Email'], ['phone', 'Phone'],
  ['neighborhood', 'Target Neighborhood'], ['listings', 'Active Listings'], ['source', 'Lead Source'],
  ['tierFit', 'Best-Fit Tier'], ['status', 'Status'], ['stage', 'Outreach Stage'],
  ['lastTouch', 'Last Touch'], ['next', 'Next Action'], ['notes', 'Notes'],
];
const cell = (v) => {
  const t = String(v ?? '');
  return /[",\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
};
const csv = [COLUMNS.map(([, h]) => h).join(','), ...rows.map((r) => COLUMNS.map(([k]) => cell(r[k])).join(','))].join('\n') + '\n';
writeFileSync(OUT, csv);

const count = (f) => rows.filter(f).length;
console.log(`wrote ${OUT}`);
console.log(`total ${rows.length} | realtors ${count((r) => r.category.startsWith('Realtor'))} | sponsors ${count((r) => !r.category.startsWith('Realtor'))}`);
