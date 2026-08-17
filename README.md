# psuedocod

A Next.js (App Router) web app in TypeScript, deployed on Railway.

## Requirements

- Node 24 (see `.nvmrc`)
- pnpm 10

## Development

```bash
pnpm install
pnpm dev
```

Open http://localhost:3000.

## Checks

```bash
pnpm lint       # eslint
pnpm typecheck  # next typegen && tsc --noEmit
pnpm test       # vitest, single run
pnpm test:watch # vitest, watch mode
```

## Layout

```
src/app/
  layout.tsx    root layout, fonts
  page.tsx      /
  globals.css   Tailwind entry point, design tokens, animations
src/assets/     images imported by components
```

Imports resolve `@/*` to `src/*`.

Images live in `src/assets/` and are imported rather than referenced by URL, so
`next/image` reads their dimensions at build time and serves resized AVIF/WebP.
Under Vitest a small plugin in `vitest.config.mts` reproduces that import shape,
which Vite otherwise resolves to a bare URL string.

## Deploy

Railway builds this with Nixpacks — it detects Next.js, runs `pnpm build`, then
`pnpm start`. `next start` reads `PORT` from the environment, so no extra
configuration is needed.

`engines.node` and `.nvmrc` pin the build to Node 24 so Railway matches local.
