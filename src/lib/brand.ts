import { SITE, withBase } from './site';

export type Brand = 'church' | 'tcc';
export const otherBrand = (brand: Brand): Brand => brand === 'church' ? 'tcc' : 'church';
/** Paths are relative to the brand root; only this helper knows the mount point. */
export function siteUrl(brand: Brand, path = '/'): string {
  return withBase(`${brand === 'tcc' ? '/community-center' : ''}${path}`);
}
export const brandInfo = {
  church: {
    ...SITE.church, crossLabel: 'Trinity Church',
    blurb: 'Worship, Bible study, and information for first-time visitors.',
    nav: [['Visit','/visit/'], ['Worship','/worship/'], ['Events','/events/'], ['About','/about/'], ['Connect','/connect/'], ['Give','/give/']],
    cta: ['Plan a Visit','/visit/'], directions: SITE.church.addressUrl,
  },
  tcc: {
    ...SITE.tcc, crossLabel: 'Community Center',
    blurb: 'Room rentals, the farmers market, and community events.',
    nav: [['Spaces','/spaces/'], ['Rent','/rent/'], ['Events','/events/'], ['Market','/market/'], ['Pantry','/pantry/'], ['Find Your Way','/map/']],
    cta: ['Rent a Space','/rent/'], directions: siteUrl('tcc', '/map/'),
  },
} as const;
