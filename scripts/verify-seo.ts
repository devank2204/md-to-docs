import fs from 'node:fs/promises';
import path from 'node:path';
import { LANDING_ROUTES } from '../apps/web/src/routes/landingData';
import { COMPARE_ROUTES } from '../apps/web/src/routes/compareRoutes';
import { TRUST_ROUTES } from '../apps/web/src/routes/trustRoutes';
import { USE_CASE_ROUTES } from '../apps/web/src/routes/useCaseRoutes';

async function verifySeoBuild() {
  const distDir = path.resolve(process.cwd(), 'apps/web/dist');
  const allRoutes = [
    ...Object.values(LANDING_ROUTES),
    ...Object.values(USE_CASE_ROUTES),
    ...Object.values(COMPARE_ROUTES),
    ...Object.values(TRUST_ROUTES),
  ];
  const errors: string[] = [];

  // 1. Verify robots.txt, sitemap.xml, llms.txt, 404.html, og-image.png exist
  for (const file of ['robots.txt', 'sitemap.xml', 'llms.txt', '404.html', 'og-image.png']) {
    try {
      await fs.access(path.join(distDir, file));
    } catch {
      errors.push(`Missing dist/${file}`);
    }
  }

  const sitemap = await fs.readFile(path.join(distDir, 'sitemap.xml'), 'utf8');
  if (!sitemap.includes('<lastmod>')) {
    errors.push('sitemap.xml is missing <lastmod> tags');
  }

  const notFound = await fs.readFile(path.join(distDir, '404.html'), 'utf8');
  if (!notFound.includes('name="robots" content="noindex"')) {
    errors.push('404.html is missing noindex meta tag');
  }

  const seenTitles = new Set<string>();
  const seenDescriptions = new Set<string>();

  for (const route of allRoutes) {
    const filePath =
      route.path === '/'
        ? path.join(distDir, 'index.html')
        : path.join(distDir, route.path.replace(/^\//, ''), 'index.html');

    let html: string;
    try {
      html = await fs.readFile(filePath, 'utf8');
    } catch {
      errors.push(`Missing prerendered HTML for ${route.path} at ${filePath}`);
      continue;
    }

    if (!sitemap.includes(`<loc>${route.canonical}</loc>`)) {
      errors.push(`sitemap.xml missing canonical URL ${route.canonical}`);
    }

    if (html.includes('landing-booting #root{visibility:hidden}')) {
      errors.push(`${route.path}: contains landing-booting visibility:hidden blocker`);
    }

    const titleMatch = html.match(/<title>(.*?)<\/title>/);
    const title = titleMatch?.[1] ?? '';
    if (!title || seenTitles.has(title)) {
      errors.push(`${route.path}: missing or duplicate <title> (${title})`);
    }
    seenTitles.add(title);

    const descMatch = html.match(/<meta name="description" content="(.*?)"/);
    const desc = descMatch?.[1] ?? '';
    if (!desc || seenDescriptions.has(desc)) {
      errors.push(`${route.path}: missing or duplicate meta description`);
    }
    seenDescriptions.add(desc);

    if (!html.includes(`<link rel="canonical" href="${route.canonical}"`)) {
      errors.push(`${route.path}: missing self-referencing canonical ${route.canonical}`);
    }

    const h1Count = (html.match(/<h1\b/g) || []).length;
    if (h1Count !== 1) {
      errors.push(`${route.path}: expected 1 <h1>, found ${h1Count}`);
    }

    const ldMatch = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
    if (!ldMatch) {
      errors.push(`${route.path}: missing JSON-LD script`);
    } else {
      try {
        const parsed = JSON.parse(ldMatch[1]);
        if (!parsed['@context'] || !Array.isArray(parsed['@graph'])) {
          errors.push(`${route.path}: JSON-LD missing @context or @graph`);
        }
      } catch (e) {
        errors.push(`${route.path}: invalid JSON-LD (${(e as Error).message})`);
      }
    }

    if (!html.includes('<footer')) {
      errors.push(`${route.path}: missing <footer> in prerendered HTML`);
    }
  }

  if (errors.length > 0) {
    console.error('SEO verification failed:\n' + errors.map((e) => ` - ${e}`).join('\n'));
    process.exit(1);
  }

  console.log(`SEO verification passed for ${allRoutes.length} routes + sitemap.xml + robots.txt + llms.txt + 404.html`);
}

verifySeoBuild().catch((err) => {
  console.error(err);
  process.exit(1);
});
