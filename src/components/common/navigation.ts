import { staticPages } from '../../data/navigation';
import type { catalog } from '../../lib/catalog/build';

const sections = [
  { title: 'JWT Tools', categories: ['jwt'] },
  { title: 'Cryptography', categories: ['key-generators', 'hashing'] },
  { title: 'Encoding', categories: ['encoding'] },
];

export function navigationFor(source: typeof catalog) {
  // The homepage already has a permanent navigation link.
  const published = source.getPublishedTools().filter(tool => tool.slug !== '');
  return {
    pages: staticPages,
    groups: sections.map(({ title, categories }) => ({
      title, links: published.filter(tool => categories.includes(tool.primaryCategoryId)),
    })).filter(group => group.links.length > 0),
  };
}
