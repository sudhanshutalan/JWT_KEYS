import { describe, expect, it } from 'vitest';
import { tools } from '../../src/data/tools';
import { catalog, createCatalog } from '../../src/lib/catalog/build';
import { validateHtmlOutput, validateRouteOwnership } from '../../src/lib/catalog/validate-output';

const [home, generator] = tools;

describe('catalog publication and ownership (FR-PAGE-006,007,018; SEO-003–006)', () => {
  it('keeps unfinished MVP tools and empty categories out of discovery and generated paths', () => {
    expect(tools).toHaveLength(11);
    expect(catalog.getPublishedRoutes()).toEqual(new Set(['/', '/tools/', '/jwt-decoder/', '/base64-encoder-decoder/', '/base64url-encoder-decoder/']));
    expect(catalog.getPublishedTools().map(tool => tool.id)).toEqual([home.id, 'jwt-decoder', 'base64-encoder-decoder', 'base64url-encoder-decoder']);
    expect(catalog.getPublishedCategories().map(category => category.id)).toEqual(['jwt', 'key-generators', 'encoding']);
    expect(catalog.getToolStaticPaths().map(path => path.params.toolSlug)).toEqual(['jwt-decoder', 'base64-encoder-decoder', 'base64url-encoder-decoder']);
  });

  it('rejects duplicate identity, missing homepage, invalid references and category membership', () => {
    expect(() => createCatalog([generator])).toThrow();
    for (const tool of [
      { ...generator, id: home.id }, { ...generator, slug: '' }, { ...generator, slug: 'blogs' },
      { ...generator, relatedToolIds: ['missing'] }, { ...generator, relatedToolIds: [generator.id] },
      { ...generator, categoryIds: [] }, { ...generator, relatedArticleIds: ['missing'] },
    ]) expect(() => createCatalog([{ ...home, relatedToolIds: [] }, tool])).toThrow();
  });

  it('rejects route and asset collisions, including drafts and normalized output names', () => {
    for (const path of ['/sample/', '/sample', '/SAMPLE/'])
      expect(() => validateRouteOwnership(['/sample/'], [path], [])).toThrow();
    for (const asset of ['sample', 'sample/index.html', 'sample/icon.svg', 'index.html'])
      expect(() => validateRouteOwnership(['/sample/'], ['/'], [asset])).toThrow();
    expect(() => validateRouteOwnership(['/sample/'], ['/'], ['favicon.svg'])).not.toThrow();
  });

  it('rejects missing, duplicate-home and unexpected HTML outputs', () => {
    const manifest = new Set(['/', '/jwt-decoder/']);
    const valid = ['index.html', 'jwt-decoder/index.html'];
    expect(() => validateHtmlOutput(manifest, [...valid, 'favicon.svg'])).not.toThrow();
    expect(() => validateHtmlOutput(manifest, ['index.html'])).toThrow();
    expect(() => validateHtmlOutput(manifest, [...valid, 'jwt-secret-key-generator/index.html'])).toThrow();
  });
});
