# QuickConvert & SEO Tools

Privacy-first browser-based file conversion and YouTube SEO tools built with Next.js App Router.

## Maintenance & Deployment Checklist

- Page badlo to `src/app/sitemap.ts` ka `FALLBACK_FILE_DATES` map update karo (`YYYY-MM-DD`).
- Vercel par `VERCEL_DEEP_CLONE=true` environment variable set karo.
- Bari WASM/model files `public/` mein na rakho (deployment storage bharta hai).

## Useful Commands

```bash
npm run dev           # Local development server
npm test              # Run unit tests (Vitest)
npm run build         # Production build (static pages + sitemap)
npm run audit:content # Read-only live sitemap content audit
npm run indexnow      # Manual IndexNow ping (requires INDEXNOW_KEY)
```
