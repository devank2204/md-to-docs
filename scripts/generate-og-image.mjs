import { chromium } from '@playwright/test';

const browser = await chromium.launch({ channel: 'msedge' });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.setContent(`<!doctype html>
<html>
  <body style="margin:0;width:1200px;height:630px;background:#faf9f6;color:#1f2421;font-family:Georgia,serif;display:flex;flex-direction:column;justify-content:center;padding:88px 96px;box-sizing:border-box;border:16px solid #f2efe9;">
    <div style="font-family:system-ui,-apple-system,sans-serif;font-size:28px;font-weight:600;letter-spacing:-0.5px;margin-bottom:28px;">
      mdtodocs<span style="font-weight:400;opacity:0.65;">.com</span>
    </div>
    <h1 style="font-size:64px;line-height:1.12;font-weight:500;margin:0 0 24px 0;letter-spacing:-0.02em;">
      Markdown to Word, Google Docs &amp; PDF
    </h1>
    <p style="font-size:28px;line-height:1.45;color:#57534e;margin:0;max-width:900px;">
      Paste Markdown or drop a file. Tables, LaTeX math, and Mermaid diagrams convert cleanly in your browser.
    </p>
  </body>
</html>`);
await page.screenshot({ path: 'apps/web/public/og-image.png' });
await browser.close();
console.log('Generated apps/web/public/og-image.png');
