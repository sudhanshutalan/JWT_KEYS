# JWTKeys

The project currently serves a working JWT Secret Key Generator on the homepage inside the shared [BaseLayout](src/layouts/BaseLayout.astro), with published-only navigation and a System/Light/Dark theme selector. Product specifications and implementation progress are in [the roadmap](docs/ROADMAP.md).

The [tools directory](src/pages/tools.astro) lists locally published tools. Its links work without JavaScript; search and category filtering run in the browser without changing the URL.

## Local setup

Use Node 24.21.0 (see [package engines](package.json)) and npm (verified with 11.19.0).
Run these commands from the repository root:

```sh
npm ci
npm run dev -- --background
npm run astro -- dev status
npm run astro -- dev logs
npm run astro -- dev stop
```

## Foundation checks

```sh
npm run lint
npm run check
npm run test:unit
npm run test:integration
npm run build
npm run audit:build
npm audit --audit-level=high
```

Astro builds static files into `dist/`; use `npm run preview` to inspect the build.
The [site configuration](src/config/site.ts) supplies the production origin to Astro.
Strict TypeScript maps `@/` to [src/](src/). The existing layout imports the
[Tailwind stylesheet](src/styles/global.css), without resetting the starter's styles.

For the responsive and keyboard checks, run `npm run build` and then
`npm run test:e2e`. The tests serve the static build on loopback using Python 3.
Use Playwright Chromium (`npx playwright install chromium`) or set
`PLAYWRIGHT_CHANNEL=chrome` to use an installed Google Chrome.

The [CI workflow](.github/workflows/checks.yml) runs these gates and Playwright on pushes and pull requests. CI uses the Chromium revision supplied by the locked Playwright package and retains its HTML report for seven days, outside the site. To view a locally generated CI-mode report, run `npx playwright show-report`. Name new requirement tests `T-{SRS ID}: observable behavior` and use synthetic inputs only.

Breadcrumb and layout tests build a separate fixture site on port 4329. They exercise future page types without adding them to the production build.

The development homepage remains marked noindex until publication. Published tools use [ToolLayout](src/layouts/ToolLayout.astro); articles and resources use [BlogLayout](src/layouts/BlogLayout.astro) and [ResourceLayout](src/layouts/ResourceLayout.astro). The layouts share one [SEO head](src/components/seo/SEOHead.astro).

Tool features can slot labeled inputs into [ToolWorkspace](src/components/ui/ToolWorkspace.astro) and bind them with the [workspace controller](src/components/ui/tool-workspace.ts). Each feature supplies its capability check, validation and input snapshot, local operation, and input cleanup. Call the returned cleanup function on unmount. The [synthetic fixture](tests/fixtures/breadcrumbs/pages/workspace.astro) demonstrates the contract without publishing a tool.

The [integration inventory](src/config/integrations.ts) is disabled in every build. The shared layout renders no vendor scripts, consent records or advertising placeholders. The [event adapter](src/lib/analytics/tracking.ts) accepts only reviewed operational fields. There are no live vendor loaders or consent provider yet; adding either requires the vendor-specific activation checks in [SECURITY §21](docs/SECURITY.md).
