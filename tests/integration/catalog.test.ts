import { expect, it } from 'vitest';
import { navigationFor } from '../../src/components/common/navigation';
import { tools } from '../../src/data/tools';
import { createCatalog } from '../../src/lib/catalog/build';

const [home, generator, decoder] = tools;

it('T-FR-PAGE-007: projects only published members, links and non-home static paths', () => {
  const fixture = createCatalog([
    { ...home, status: 'published', relatedToolIds: [generator.id, decoder.id] },
    { ...generator, status: 'published' }, { ...decoder, status: 'draft', relatedToolIds: [] },
  ]);
  const navigation = navigationFor(fixture);
  expect(navigation.groups.map(group => group.title)).toEqual(['JWT Tools']);
  expect(navigation.groups[0].links.map(link => link.id)).toEqual([generator.id]);
  expect(fixture.getRelatedTools(home.id).map(tool => tool.id)).toEqual([generator.id]);
  expect(fixture.getToolById(decoder.id)).toBeUndefined();
  expect(fixture.getToolsByCategory('jwt')).toHaveLength(2);
  expect(fixture.getFeaturedTools().map(tool => tool.id)).toEqual([home.id]);
  expect(fixture.getPublishedCategories().map(category => category.route)).toEqual(['/categories/jwt/', '/categories/key-generators/']);
  expect(fixture.getPublishedRoutes()).toEqual(new Set(['/', '/tools/', '/jwt-generator/']));
  expect(fixture.getToolStaticPaths().map(path => path.params)).toEqual([{ toolSlug: generator.slug }]);
});
