import { ROUTES } from './routes';

// Only add standalone pages here once their Astro routes exist.
export const staticPages = [
  { title: 'Home', route: ROUTES.HOME },
  { title: 'Tools', route: ROUTES.TOOLS },
] as const;
