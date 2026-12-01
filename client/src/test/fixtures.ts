import type { Agent, Property, PropertyDetail, Sponsor } from '@shared/types';

export const property: Property = {
  id: 'prop-101',
  title: 'Mid-Century Modern Villa',
  address: { street: '1428 Elm Avenue', city: 'Pasadena', state: 'CA', zipCode: '91104' },
  price: 1250000,
  bedrooms: 3,
  bathrooms: 2,
  squareFeet: 2100,
  imageUrl: 'https://example.com/villa.jpg',
  imageAlt: 'Front view of single-story mid-century home',
  propertyType: 'single-family',
  featured: false,
};

export const featuredProperty: Property = {
  ...property,
  id: 'prop-104',
  title: 'Altadena Timber-Frame Retreat',
  address: { street: '3170 Canyon Crest Road', city: 'Altadena', state: 'CA', zipCode: '91001' },
  price: 1480000,
  featured: true,
};

export const agent: Agent = {
  id: 'agent-01',
  fullName: 'Dana Whitfield',
  brokerage: 'Arroyo & Oak Realty',
  phone: '(555) 010-0101',
  licenseNumber: 'DRE #DEMO-0101',
  directContact: true,
};

export const propertyDetail: PropertyDetail = {
  ...property,
  description: 'Single-level living with walls of glass.',
  agent,
};

export const sponsor: Sponsor = {
  id: 'spon-01',
  businessName: 'Pacific Coast Mortgage',
  headline: 'Lock in 30-year fixed rates under 5.8% this week only.',
  ctaText: 'Check Eligibility',
  targetUrl: 'https://example.com/rates',
  logoUrl: 'https://example.com/logo.png',
  logoAlt: 'Pacific Coast Mortgage geometric triangle corporate emblem',
  placement: 'header',
  category: 'mortgage',
  nmlsId: 'DEMO-0001',
  preview: false,
};

export const detailSponsor: Sponsor = {
  ...sponsor,
  id: 'spon-02',
  businessName: 'Foothill Shield Home Insurance',
  headline: 'Bundle home and auto: quotes in 10 minutes, no obligation.',
  ctaText: 'Get a Quote',
  targetUrl: 'https://example.com/insurance',
  logoUrl: '/sponsor-logos/foothill-shield.svg',
  logoAlt: 'Foothill Shield Home Insurance shield logo',
  placement: 'detail',
  category: 'insurance',
  nmlsId: null,
};

export const previewSponsor: Sponsor = {
  ...sponsor,
  id: 'spon-03',
  businessName: 'Apex Lending Group',
  headline: 'Pre-approved in 24 hours. Local loan officers, local closings.',
  ctaText: 'Start Pre-Approval',
  targetUrl: 'https://example.com/apex',
  preview: true,
};
