# Agent Cost Radar — Docs site

Static documentation site, built with [Astro](https://astro.build) + [Starlight](https://starlight.astro.build).

Lives at: `https://aimayak-acr-docs.pages.dev` (custom domain coming: `docs.acr.aimayak.dev`).

## Local dev

```bash
cd docs
npm install --legacy-peer-deps
npm run dev          # localhost:4321
npm run build        # → dist/
npm run preview      # serve dist/ locally
```

## Editing content

All pages live in `src/content/docs/*.md`. The sidebar is configured in `astro.config.mjs`.

To add a new page:

1. Create `src/content/docs/my-page.md` with frontmatter `title:` and `description:`.
2. Add it to the sidebar in `astro.config.mjs` under the appropriate section.
3. `npm run dev` and check the link works.
4. Commit + push to `main` — GitHub Actions auto-deploys.

## Theme

Dark-first, monospace headings, cyan radar accent (matches landing page brand). Customizations in `src/styles/custom.css`.

Users can toggle to light mode via the icon in the top-right of the rendered site.

## Deploy

Auto-deployed via `.github/workflows/deploy-docs.yml` on push to `main` when `docs/**` changes.

Required GitHub secrets:

- `CLOUDFLARE_API_TOKEN` — token with `Pages:Edit` scope
- `CLOUDFLARE_ACCOUNT_ID` — your CF account ID

Manual deploy from local:

```bash
cd docs
npm run build
wrangler pages deploy dist --project-name=aimayak-acr-docs
```

## Why Astro + Starlight

- **Output is static HTML** — deploys anywhere, no runtime, no server, no auth required to read.
- **Dark theme + search built in** — no extra JS frameworks needed.
- **Edit-on-GitHub link** — auto-generated per page.
- **Pagination, sidebar, mobile responsive** — all out of the box.
- **MIT licensed** — both Astro and Starlight.

Total page weight: ~100kb gzipped per page (vs ~600kb for Mintlify, vs ~1MB for Docusaurus). Loads fast on slow networks.

## License

MIT — same as the SDK.
