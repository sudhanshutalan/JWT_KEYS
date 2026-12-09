import { categories } from '../../data/categories';
import { staticPages } from '../../data/navigation';
import { getCategoryUrl, getToolUrl, ROUTES } from '../../data/routes';
import { tools } from '../../data/tools';
import type { CategoryId, ToolDefinition } from '../../types/catalog';

function requireUnique(values: readonly string[], label: string) {
  if (new Set(values).size !== values.length) throw new Error('Duplicate ' + label);
}

export function createCatalog(definitions: readonly ToolDefinition[], articleIds: readonly string[] = []) {
  const records = definitions.map(tool => ({ ...tool, route: getToolUrl(tool.slug) }));
  requireUnique(records.map(tool => tool.id), 'tool ID');
  requireUnique(records.map(tool => tool.route), 'tool route');
  requireUnique(categories.map(category => category.id), 'category ID');
  const byId = new Map(records.map(tool => [tool.id, tool]));
  if (byId.get('jwt-secret-generator')?.slug !== '') throw new Error('Missing homepage tool');

  for (const tool of records) {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(tool.id)) throw new Error('Invalid tool ID');
    requireUnique(tool.categoryIds, 'category membership');
    if (!tool.categoryIds.includes(tool.primaryCategoryId) ||
        tool.categoryIds.some(id => !categories.some(category => category.id === id))) {
      throw new Error('Invalid category membership: ' + tool.id);
    }
    requireUnique(tool.relatedToolIds, 'related tool');
    if (tool.relatedToolIds.some(id => !byId.has(id) || id === tool.id) ||
        tool.relatedArticleIds.some(id => !articleIds.includes(id))) {
      throw new Error('Invalid related reference: ' + tool.id);
    }
  }

  const published = records.filter(tool => tool.status === 'published');
  const getToolsByCategory = (id: CategoryId) => published.filter(tool => tool.categoryIds.includes(id));
  const getPublishedCategories = () => categories.filter(category => getToolsByCategory(category.id).length)
    .map(category => ({ ...category, route: getCategoryUrl(category.id) }));
  return {
    getPublishedTools: () => published.slice(),
    getToolById: (id: string) => published.find(tool => tool.id === id),
    getToolsByCategory,
    getFeaturedTools: () => published.filter(tool => tool.featured),
    getRelatedTools: (id: string) => {
      const source = published.find(tool => tool.id === id);
      return published.filter(tool => source?.relatedToolIds.includes(tool.id));
    },
    getPublishedCategories,
    getPublishedRoutes: () => new Set<string>([
      ...staticPages.map(page => page.route),
      ...published.map(tool => tool.route),
    ]),
    getToolStaticPaths: () => published.filter(tool => tool.route !== ROUTES.HOME)
      .map(tool => ({ params: { toolSlug: tool.slug }, props: { tool } })),
  };
}

export const catalog = createCatalog(tools);
