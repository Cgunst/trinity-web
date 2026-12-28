import { SITE, withBase } from './site';

export type Brand = 'church' | 'tcc';
export const otherBrand = (brand: Brand): Brand => brand === 'church' ? 'tcc' : 'church';
/** Paths are relative to the brand root; only this helper knows the mount point. */
export function sitePath(brand: Brand, path = '/'): string {
  return `${brand === 'tcc' ? '/community-center' : ''}${path}`;
}
export function siteUrl(brand: Brand, path = '/'): string {
  return withBase(sitePath(brand, path));
}
export const brandInfo = {
  church: {
    ...SITE.church, crossLabel: 'Trinity Church',
    blurb: 'Worship, Bible study, and information for first-time visitors.',
    nav: [['Worship','/worship/'], ['Events','/events/'], ['About','/about/'], ['Connect','/connect/'], ['Give','/give/']],
    cta: ['Plan a Visit','/visit/'], visitorLink: SITE.church.addressUrl,
  },
  tcc: {
    ...SITE.tcc, crossLabel: 'Community Center',
    blurb: 'Room rentals, the farmers market, and community events.',
    nav: [['Spaces','/spaces/'], ['Events','/events/'], ['Market','/market/'], ['Pantry','/pantry/'], ['Map preview','/map/']],
    cta: ['Rent a Space','/rent/'], visitorLink: siteUrl('tcc', '/spaces/'),
  },
} as const;
