import { describe, expect, it } from 'vitest';
import {
  ROUTES, getBlogPageUrl, getBlogUrl, getCanonicalUrl, getCategoryUrl,
  getHandbookUrl, getServiceUrl, getToolUrl,
} from '../../src/data/routes';

describe('route policy (FR-PAGE-016–018,022; SEO-002,004)', () => {
  it('gives the homepage and ten other MVP tools their canonical paths', () => {
    expect(getToolUrl('')).toBe('/');
    for (const slug of [
      'jwt-generator', 'jwt-decoder', 'jwt-validator', 'base64-encoder-decoder',
      'base64url-encoder-decoder', 'hash-generator', 'hmac-generator',
      'aes-key-generator', 'rsa-key-generator', 'api-key-generator',
    ]) expect(getToolUrl(slug)).toBe('/' + slug + '/');
    expect(getServiceUrl('sample-service')).toBe('/sample-service/');
    expect(() => getServiceUrl('')).toThrow();
  });

  it('separates article, category, handbook and pagination paths', () => {
    expect(getCategoryUrl('jwt')).toBe('/categories/jwt/');
    expect(getBlogUrl('intro-to-jwt')).toBe('/blogs/intro-to-jwt/');
    expect(getHandbookUrl('claims')).toBe('/handbook/claims/');
    expect(getBlogPageUrl(1)).toBe('/blogs/');
    expect(getBlogPageUrl(2)).toBe('/blogs/page/2/');
    expect(() => getBlogUrl('page')).toThrow();
    for (const page of [0, -1, 1.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1])
      expect(() => getBlogPageUrl(page)).toThrow();
  });

  it('rejects invalid slugs across all namespaces', () => {
    for (const helper of [getToolUrl, getServiceUrl, getBlogUrl, getHandbookUrl, getCategoryUrl]) {
      for (const slug of ['JWT', 'a--b', '-a', 'a-', '../a', 'a/b', 'a?b', 'a#b', '%2f', 'a b'])
        expect(() => helper(slug)).toThrow();
    }
  });

  it('protects static pages, assets and reserved namespaces from flat routes', () => {
    for (const slug of ['tools', 'blogs', 'blog', 'about', 'handbook', 'categories', 'privacy-policy',
      'documentation', 'assets', '_astro', '404', 'robots.txt', 'favicon.svg', 'jwt-secret-key-generator']) {
      expect(() => getToolUrl(slug)).toThrow();
      expect(() => getServiceUrl(slug)).toThrow();
    }
  });

  it('uses the production origin and preserves HTML and file endings only for published paths', () => {
    const published = new Set<string>(Object.values(ROUTES));
    for (const path of published) expect(getCanonicalUrl(path, published)).toBe('https://jwtkeys.com' + path);
    expect(() => getCanonicalUrl('/draft/', published)).toThrow();
    for (const path of ['/tools', '//other/', '/a/../b/', '/a%2fb/', '/?q=x', '/#x', '/404.html/',
      'https://other/', '/A/', '/a\\b/']) {
      expect(() => getCanonicalUrl(path, new Set([path]))).toThrow();
    }
  });
});
