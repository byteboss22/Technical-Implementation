import type { Property, Sponsor } from '@shared/types';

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
};

export const sponsor: Sponsor = {
  id: 'spon-01',
  businessName: 'Pacific Coast Mortgage',
  headline: 'Lock in 30-year fixed rates under 5.8% this week only.',
  ctaText: 'Check Eligibility',
  targetUrl: 'https://example.com/rates',
  logoUrl: 'https://example.com/logo.png',
  logoAlt: 'Pacific Coast Mortgage geometric triangle corporate emblem',
};
