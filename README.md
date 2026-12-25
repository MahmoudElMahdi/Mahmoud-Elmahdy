# Mahmoud Elmahdy — Data Analyst & BI Developer Portfolio

Bilingual (English `/` & German `/de/`) static portfolio website showcasing data analytics, Business Intelligence, SQL Data Warehouse, Excel/VBA automation, and Python/ML case studies.

**Live site:** https://mahmoud-elmahdy.vercel.app/

## Tech Stack

- **Static Site Generator:** [Eleventy (11ty)](https://www.11ty.dev/) v3 (zero client-side frameworks)
- **Styling & Interactivity:** Semantic HTML5, custom CSS design tokens (Light & Dark themes, WCAG AA), vanilla JavaScript (filterable project catalog, native `<dialog>` zoomable lightbox, floating quick dock, one-click email copy)
- **Typography & Privacy:** Self-hosted Inter variable fonts, inline SVG icons, zero third-party embeds or tracking cookies
- **Hosting:** Vercel (`vercel.json` clean URLs, 301 redirects, caching & strict security headers)

## Local Development & Build

```bash
npm install
npm run dev      # Local dev server with live reload
npm run build    # Builds _site/ and runs scripts/check-site.mjs
```

## Managing Projects (`src/_data/projects.json`)

All case studies are data-driven from `src/_data/projects.json`:

- **Featured grid (6 slots):** Set `"featured": true`, `"ready": true`, and `"featuredOrder": 1..6`. The homepage renders ready featured projects sorted by `featuredOrder` and adapts cleanly for 4–6 items.
- **Swapping a featured project:** Set `"featured": false` on the demoted entry (it moves to "More projects" and keeps its case-study page) and set `"featured": true` with the desired `featuredOrder` on the replacement entry.
- **Adding optional links:** Populate `"githubUrl"`, `"liveDashboardUrl"`, or `"links"` on any project entry; empty fields are omitted automatically.
- **Hidden entries:** Keep `"ready": false` to exclude an upcoming project from `_site/` until its copy and images are ready.
- **Images:** Place PNG/JPG assets in `src/assets/images/projects/<slug>/` alongside `480w` and `960w` WebP variants, and register dimensions in `src/_data/imageMeta.json`.

## Contact & License

- **Website:** https://mahmoud-elmahdy.vercel.app/
- **Email:** mahmoud.ilmahdy1@gmail.com
- **LinkedIn:** https://www.linkedin.com/in/mahmoud-il-mahdy/
- **License:** MIT (see `LICENSE`)
