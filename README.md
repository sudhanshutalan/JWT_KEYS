# JWTKeys

The project currently serves the original Astro starter homepage. Product specifications and implementation progress are in [the roadmap](docs/ROADMAP.md).

## Local setup

Use Node 24.21.0 (see [.nvmrc](.nvmrc)) and npm (verified with 11.19.0).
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
npm run build
npm audit
```

Astro builds static files into `dist/`; use `npm run preview` to inspect the build.
The [site configuration](src/config/site.ts) supplies the production origin to Astro.
Strict TypeScript maps `@/` to [src/](src/). The existing layout imports the
[Tailwind stylesheet](src/styles/global.css), without resetting the starter's styles.
