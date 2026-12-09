import { readdirSync } from 'node:fs';
import type { AstroIntegration } from 'astro';
import { tools } from '../../data/tools';
import { getToolUrl } from '../../data/routes';
import { catalog } from './build';

function filesUnder(root: string | URL): string[] {
  return readdirSync(root, { recursive: true, encoding: 'utf8' });
}

export function validateRouteOwnership(toolPaths: string[], otherPaths: string[], assets: string[]) {
  const owners = new Set<string>();
  for (const path of [...otherPaths, ...toolPaths]) {
    const normalized = path.replace(/\/$/, '').toLowerCase();
    if (owners.has(normalized)) throw new Error('Route collision: ' + path);
    owners.add(normalized);
  }
  for (const name of assets) {
    const path = '/' + name.toLowerCase();
    const root = '/' + name.split('/')[0].toLowerCase();
    if (owners.has(root) || owners.has(path) || owners.has(path.replace(/\/index\.html$/, ''))) {
      throw new Error('Public asset collision: ' + name);
    }
  }
}

export function validateHtmlOutput(paths: ReadonlySet<string>, files: string[]) {
  const expected = new Set([...paths].map(path => path.endsWith('/') ? path.slice(1) + 'index.html' : path.slice(1)));
  const actual = files.filter(path => path.endsWith('.html'));
  if (expected.size !== actual.length || actual.some(path => !expected.has(path))) {
    throw new Error('HTML build output differs from the published route manifest');
  }
}

export function catalogChecks(): AstroIntegration {
  let publicDir: URL;
  return {
    name: 'jwtkeys-catalog',
    hooks: {
      'astro:config:setup': ({ config }) => { publicDir = config.publicDir; },
      'astro:routes:resolved': ({ routes }) => {
        const staticPaths = routes.flatMap(route =>
          route.origin === 'project' && route.pathname ? [route.pathname] : []);
        validateRouteOwnership(tools.filter(tool => tool.slug).map(tool => getToolUrl(tool.slug)),
          staticPaths, filesUnder(publicDir));
      },
      'astro:build:done': ({ dir }) => validateHtmlOutput(catalog.getPublishedRoutes(), filesUnder(dir)),
    },
  };
}
