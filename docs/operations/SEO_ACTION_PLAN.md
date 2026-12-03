# MDToDocs SEO & AI Search (GEO) Action Plan

Single canonical, dynamically weighted backlog for `mdtodocs.com`, aligned with `claude-seo` audit weights and [PRODUCT.md](../../PRODUCT.md) / [DESIGN.md](../../DESIGN.md) constraints.

## Dynamic Priority Formula

Every item is scored dynamically using `claude-seo` category weights:

$$\text{Priority Score} = \frac{\text{Category Weight} \times \text{Impact}_{1..10}}{\text{Effort}_{1..5}}$$

| Category | Weight (`W`) |
|---|---|
| Content Quality & E-E-A-T | `23` |
| Technical SEO | `22` |
| On-Page SEO | `20` |
| Schema / Structured Data | `10` |
| Performance (CWV) | `10` |
| AI Search Readiness (GEO / Agentic) | `10` |
| Images / Social Cards | `5` |

Items are ordered **highest Priority Score first** (recompute whenever Impact, Effort, or Status changes).

---

## Weighted Backlog

| Score | ID | Item | Category (W) | Impact | Effort | Status | Iteration | Verification / Falsifiability |
|---:|---|---|---|---|---|---|---|---|
| **220.0** | `SEO-01` | **301 redirect `mdtodocs.netlify.app/*` → `mdtodocs.com/:splat` (`force=true`) + `noindex` on deploy previews** | Technical (22) | 10 | 1 | `done` | Iter 1 | `curl -sI https://mdtodocs.netlify.app/` returns `301` → `https://mdtodocs.com/`; `site:mdtodocs.netlify.app` drops from index |
| **115.0** | `SEO-02` | **Populate unique `featureBullets`, `formatMatrix`, `limitations`, `faqs` per route & render visibly (not hidden in `<details>`)** | Content (23) | 10 | 2 | `done` | Iter 1 | Every landing route in `dist/` has unique visible `<table>`, feature list, and ≥300–500 words without duplicate boilerplate |
| **110.0** | `SEO-03` | **Remove `landing-booting` `visibility:hidden` on `#root` in `prerender.ts`** | Technical (22) | 10 | 2 | `done` | Iter 1 | No-JS & initial-paint HTML renders `#root` visible immediately; FCP/LCP improves in Lighthouse |
| **100.0** | `SEO-04` | **Add `<SiteFooter />` to prerendered `/text-compare/` & `/json-compare/` + contextual in-body cross-links** | On-Page (20) | 10 | 2 | `done` | Iter 1 | Compare routes contain `<footer` links; every converter page links in-body to ≥2 related tools |
| **80.0** | `SEO-05` | **Upgrade JSON-LD to `@graph` (`WebApplication` + free `Offer` + `BreadcrumbList` + `Organization` + `WebSite`)** | Schema (10) | 8 | 1 | `done` | Iter 1 | JSON-LD parses cleanly in build test and Google Rich Results Test with zero errors |
| **76.7** | `SEO-06` | **Create crawlable `/privacy/` and `/about/` prerendered pages linked via `<a href>` in `SiteFooter`** | Content (23) | 10 | 3 | `done` | Iter 2 | Prerendered `/privacy/` & `/about/` exist in `dist/`, `sitemap.xml`, `llms.txt`; `SiteFooter` uses `<a href>` |
| **70.0** | `SEO-07` | **Generate `/llms.txt` + explicit AI search crawler rules (`OAI-SearchBot`, `Claude-SearchBot`, `PerplexityBot`) in `robots.txt`** | GEO (10) | 7 | 1 | `done` | Iter 1 | `https://mdtodocs.com/llms.txt` returns `200` with valid Markdown index; `robots.txt` lists AI crawlers |
| **66.7** | `SEO-08` | **Align `/` `<h1>` and above-the-fold copy with primary search intent (`Markdown to Word, Google Docs & PDF`) while preserving `DESIGN.md` typography** | On-Page (20) | 10 | 3 | `skipped` | Deferred | Protected by `DESIGN.md` & `identity.spec.ts` / `seo.spec.ts` (`HomeIntroduction` authority); requires explicit owner approval |
| **66.0** | `SEO-09` | **Add `<lastmod>` to `sitemap.xml` + automated CI SEO assertion gate after `pnpm build`** | Technical (22) | 6 | 2 | `done` | Iter 1 | `sitemap.xml` has valid `YYYY-MM-DD` `<lastmod>`; `pnpm verify:seo` fails if any route misses title/canonical/h1/JSON-LD |
| **46.0** | `SEO-10` | **Programmatic long-tail use-case pages (`/chatgpt-to-word/`, `/claude-to-google-docs/`, `/markdown-tables-to-word/`)** | Content (23) | 8 | 4 | `done` | Iter 2 | `useCaseRoutes.ts` auto-generates prerendered HTML, `sitemap.xml`, and `llms.txt` entries |
| **40.0** | `SEO-11` | **Optimize Google Fonts loading (async `media="print" onload`) + sync `cleanBaseTemplate()`** | Performance (10) | 8 | 2 | `done` | Iter 2 | `index.html` and `prerender.ts` load Google Fonts non-blocking with `<noscript>` fallback and synced `appAppearance` |
| **25.0** | `SEO-12` | **Generate `1200×630` Open Graph image (`/og-image.png`) and switch `twitter:card` to `summary_large_image`** | Images (5) | 10 | 2 | `done` | Iter 2 | `apps/web/public/og-image.png` (`1200×630`) verified in `dist/`; `prerender.ts` emits `summary_large_image` |
| **22.0** | `SEO-13` | **Add `Content-Security-Policy` header in `netlify.toml`** | Technical (22) | 3 | 3 | `done` | Iter 2 | CSP header added in `netlify.toml` allowing `'wasm-unsafe-eval'`, Google Fonts, and `blob:` workers |
| **20.0** | `SEO-14` | **Automated CI & weekly SEO build/drift workflow** | GEO (10) | 6 | 3 | `done` | Iter 2 | `.github/workflows/seo-check.yml` runs `build && prerender && verify:seo` on push, PR, and weekly cron |
