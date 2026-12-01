// Row → JSON shapes. These mirror shared/types.ts (Property, PropertyDetail,
// Agent, Sponsor); keep them in sync.
/* eslint-disable @typescript-eslint/no-explicit-any -- pg rows are untyped */

export function toProperty(row: any) {
  return {
    id: row.id,
    title: row.title,
    price: row.price,
    bedrooms: row.bedrooms,
    bathrooms: parseFloat(row.bathrooms),
    squareFeet: row.square_feet,
    imageUrl: row.image_url,
    imageAlt: row.image_alt,
    propertyType: row.property_type,
    featured: Boolean(row.featured),
    address: {
      street: row.street,
      city: row.city,
      state: row.state,
      zipCode: row.zip_code,
    },
  };
}

export function toPropertyDetail(row: any) {
  return {
    ...toProperty(row),
    description: row.description ?? null,
    agent: row.agent_id
      ? {
          id: row.agent_id,
          fullName: row.agent_full_name,
          brokerage: row.agent_brokerage,
          phone: row.agent_phone,
          licenseNumber: row.agent_license_number,
          // Agent Profile & Direct Contact seat: enables Schedule Tour / Message Agent
          directContact: row.agent_partner_plan === 'profile',
        }
      : null,
  };
}

export function toSponsor(row: any) {
  return {
    id: row.id,
    businessName: row.business_name,
    headline: row.headline,
    ctaText: row.cta_text,
    targetUrl: row.target_url,
    logoUrl: row.logo_url,
    logoAlt: row.logo_alt,
    placement: row.placement,
    category: row.category,
    nmlsId: row.nmls_id ?? null,
    preview: row.status !== 'active',
  };
}
