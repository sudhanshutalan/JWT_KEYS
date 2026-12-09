import { canonicalOrigin } from '../config/site';

export const ROUTES = {
  HOME: '/', TOOLS: '/tools/', BLOGS: '/blogs/', HANDBOOK: '/handbook/',
  ABOUT: '/about/', CONTACT: '/contact/', PRIVACY: '/privacy-policy/',
  TERMS: '/terms-of-service/', NOT_FOUND: '/404.html', ROBOTS: '/robots.txt',
  ADS: '/ads.txt', SITEMAP: '/sitemap-index.xml',
} as const;

const reservedRootSlugs = new Set([
  ...Object.values(ROUTES).map(path => path.split('/')[1]),
  'blog', 'categories', 'documentation', 'libraries', 'specifications',
  'faq', 'cookie-policy', 'search', '404', 'api', 'assets', 'mcp', 'extension',
  '_astro', '.well-known', 'favicon.ico', 'favicon.svg', 'jwt-secret-key-generator',
]);

const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function validatedSlug(slug: string): string {
  if (typeof slug !== 'string' || !slugPattern.test(slug)) throw new Error('Invalid slug');
  return slug;
}

function rootPath(slug: string): string {
  validatedSlug(slug);
  if (reservedRootSlugs.has(slug)) throw new Error('Reserved root slug');
  return `/${slug}/`;
}

export const getServiceUrl = rootPath;
export const getToolUrl = (slug: string) => slug === '' ? ROUTES.HOME : rootPath(slug);
export const getCategoryUrl = (slug: string) => `/categories/${validatedSlug(slug)}/`;
export const getHandbookUrl = (slug: string) => `${ROUTES.HANDBOOK}${validatedSlug(slug)}/`;

export function getBlogUrl(slug: string): string {
  if (slug === 'page') throw new Error('Reserved blog pagination namespace');
  return `${ROUTES.BLOGS}${validatedSlug(slug)}/`;
}

export function getBlogPageUrl(page: number): string {
  if (!Number.isSafeInteger(page) || page < 1) throw new Error('Invalid blog page number');
  return page === 1 ? ROUTES.BLOGS : `${ROUTES.BLOGS}page/${page}/`;
}

export function getCanonicalUrl(path: string, publishedPaths: ReadonlySet<string>): string {
  if (!publishedPaths.has(path)) throw new Error('Unpublished path');
  const htmlPath = /^\/(?:[a-z0-9]+(?:-[a-z0-9]+)*\/)*$/;
  const filePath = /^\/(?:[a-z0-9]+(?:-[a-z0-9]+)*\/)*[a-z0-9]+(?:-[a-z0-9]+)*\.[a-z0-9]+$/;
  if (!htmlPath.test(path) && !filePath.test(path)) throw new Error('Invalid canonical path');
  return canonicalOrigin + path;
}
