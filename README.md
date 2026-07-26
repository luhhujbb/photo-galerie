# Jean-Baptiste Besselat Galerie

Fully static photo gallery (Vite + React + TypeScript).

## Setup

```bash
pnpm install
pnpm dev
```

## Config

| File | Purpose |
| --- | --- |
| `public/config/header.json` | Brand title lines, tagline, document title |
| `public/config/years.json` | Years and background filenames |
| `public/config/year-YYYY.json` | Photos for a year |

Example `header.json`:

```json
{
  "titleLines": ["Jean-Baptiste Besselat", "Galerie"],
  "tagline": "A vertical journey through the years",
  "documentTitle": "Jean-Baptiste Besselat Galerie"
}
```

## Scripts

| Command | Description |
| --- | --- |
| `pnpm dev` | Dev server |
| `pnpm build` | Typecheck + production build → `dist/` |
| `pnpm preview` | Preview production build |
| `pnpm typecheck` | TypeScript only |
| `pnpm lint` | Oxlint |
