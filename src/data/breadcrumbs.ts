import { ROUTES } from './routes';

export interface BreadcrumbItem {
  label: string;
  href: string;
}

const sections = {
  tools: { label: 'Tools', href: ROUTES.TOOLS },
  blogs: { label: 'Blogs', href: ROUTES.BLOGS },
  handbook: { label: 'Handbook', href: ROUTES.HANDBOOK },
} as const;

export function getBreadcrumbs(current: BreadcrumbItem, section?: keyof typeof sections) {
  const home = { label: 'Home', href: ROUTES.HOME };
  return section ? [home, sections[section], current] : [home, current];
}
