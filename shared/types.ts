// shared/types.ts — API contracts shared by client and server.
// Server mappers in server/src/mappers.ts produce these shapes.
export interface Address {
  street: string;
  city: string;
  state: string;
  zipCode: string;
}

export interface Property {
  id: string;
  title: string;
  address: Address;
  price: number;
  bedrooms: number;
  bathrooms: number;
  squareFeet: number;
  imageUrl: string;
  imageAlt: string;
  propertyType: 'single-family' | 'condo' | 'townhouse';
  /** Featured Property Spot (paid placement): shown first with a badge. */
  featured: boolean;
}

/** Public listing-agent profile. The agent's email is never sent to browsers. */
export interface Agent {
  id: string;
  fullName: string;
  brokerage: string;
  phone: string;
  licenseNumber: string;
  /** Agent Profile & Direct Contact seat: enables Schedule Tour / Message Agent. */
  directContact: boolean;
}

export interface PropertyDetail extends Property {
  description: string | null;
  agent: Agent | null;
}

export type SponsorPlacement = 'header' | 'detail';

export interface Sponsor {
  id: string;
  businessName: string;
  headline: string;
  ctaText: string;
  targetUrl: string;
  logoUrl: string;
  logoAlt: string;
  placement: SponsorPlacement;
  category: 'mortgage' | 'title' | 'insurance' | 'inspection';
  /** Shown on mortgage ads (required before a mortgage sponsor can go live). */
  nmlsId: string | null;
  /** True for a prospect's draft shown via a preview link; never tracked. */
  preview: boolean;
}

export interface LeadRequest {
  propertyId: string;
  kind: 'tour' | 'message';
  name: string;
  email: string;
  phone?: string;
  message: string;
  /** Honeypot: always empty for humans. */
  website?: string;
}

export interface TrackEvent {
  kind: 'impression' | 'click';
  subjectType: 'sponsor' | 'property';
  subjectId: string;
  placement: 'header' | 'detail' | 'grid';
  pageViewId: string;
}
