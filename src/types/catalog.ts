import type { categories } from '../data/categories';

export type CategoryId = typeof categories[number]['id'];
export interface ToolDefinition {
  id: string;
  slug: string;
  title: string;
  description: string;
  aliases: readonly string[];
  categoryIds: readonly CategoryId[];
  primaryCategoryId: CategoryId;
  icon: 'key-round' | 'binary' | 'braces' | 'hash' | 'shield-check';
  featured: boolean;
  status: 'draft' | 'published';
  relatedToolIds: readonly string[];
  relatedArticleIds: readonly string[];
  seoTitle: string;
  seoDescription: string;
}
