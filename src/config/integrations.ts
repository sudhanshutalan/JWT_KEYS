export type Purpose = 'analytics' | 'advertising' | 'replay';
export type Consent = Readonly<Record<Purpose, 'unknown' | 'denied' | 'granted'>>;
export type PageKind = 'home' | 'tool' | 'article' | 'resource';

export const initialConsent: Consent = {
  analytics: 'unknown', advertising: 'unknown', replay: 'unknown',
};

interface Vendor {
  purpose: Purpose;
  owner: 'direct' | 'gtm';
  enabled: boolean;
  publicId: string | null;
}

// Build-time inventory. No environments have approved properties or loaders yet.
export const vendors = {
  gtm: { purpose: 'analytics', owner: 'direct', enabled: false, publicId: null },
  ga4: { purpose: 'analytics', owner: 'gtm', enabled: false, publicId: null },
  googleAds: { purpose: 'advertising', owner: 'gtm', enabled: false, publicId: null },
  adsense: { purpose: 'advertising', owner: 'direct', enabled: false, publicId: null },
  metaPixel: { purpose: 'advertising', owner: 'gtm', enabled: false, publicId: null },
  clarity: { purpose: 'replay', owner: 'direct', enabled: false, publicId: null },
} as const satisfies Record<string, Vendor>;

export function permitsVendor(vendor: keyof typeof vendors, consent: Consent): boolean {
  const config: Vendor = vendors[vendor];
  if (!config.enabled || !config.publicId || consent[config.purpose] !== 'granted') return false;
  return config.owner === 'direct' || permitsVendor('gtm', consent);
}
