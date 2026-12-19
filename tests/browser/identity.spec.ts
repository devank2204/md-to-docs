import { test, expect } from '@playwright/test';

for (const width of [390, 1440]) {
  test(`incumbent home typography and approved reference wordmark at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    const heading = page.getByRole('heading', {
      name: 'Markdown to Docs',
      exact: true,
    });
    const description = page.getByText(
      'Paste Markdown or drop a file. Diagrams, tables, and formatting convert cleanly to Google Docs, Word, and PDF.',
      { exact: true },
    );
    await expect(heading).toBeVisible();
    await expect(description).toBeVisible();
    const headingStyle = await heading.evaluate((node) => {
      const style = getComputedStyle(node);
      return {
        family: style.fontFamily,
        weight: style.fontWeight,
        style: style.fontStyle,
        size: style.fontSize,
        lineHeight: style.lineHeight,
        tracking: style.letterSpacing,
      };
    });
    const bodyStyle = await description.evaluate((node) => {
      const style = getComputedStyle(node);
      return {
        family: style.fontFamily,
        weight: style.fontWeight,
        style: style.fontStyle,
        size: style.fontSize,
        lineHeight: style.lineHeight,
        tracking: style.letterSpacing,
      };
    });
    expect(headingStyle.family).toBe('Newsreader, serif');
    expect(headingStyle).toMatchObject({
      weight: '500',
      style: 'normal',
      size: width < 640 ? '30px' : '48px',
      lineHeight: width < 640 ? '37.5px' : '48px',
      tracking: width < 640 ? '-0.75px' : '-1.2px',
    });
    expect(bodyStyle.family).toBe('Newsreader, serif');
    expect(bodyStyle).toMatchObject({
      weight: '400',
      style: 'normal',
      size: width < 640 ? '16px' : '18px',
      lineHeight: width < 640 ? '26px' : '28px',
      tracking: 'normal',
    });
    await expect(heading.locator('em')).toHaveCount(0);
    const brand = page.getByText('mdtodocs', { exact: true }).first();
    const brandStyle = await brand.evaluate((node) => {
      const style = getComputedStyle(node);
      return {
        family: style.fontFamily,
        size: style.fontSize,
        weight: style.fontWeight,
        lineHeight: style.lineHeight,
        tracking: style.letterSpacing,
      };
    });
    // Explicitly approved by the user's grouped-sidebar screenshot, 2026-11-15.
    expect(brandStyle.family).toContain('Inter Variable');
    expect(brandStyle).toMatchObject({
      size: '16px',
      weight: '600',
      lineHeight: '24px',
      tracking: '-0.5px',
    });
    await expect(page.getByText('.com', { exact: true }).first()).toBeVisible();
    await expect(page.locator('.brand-wordmark img')).toHaveCount(0);
    await expect(page.locator('.brand-wordmark-domain').first()).toHaveCSS('font-size', '16px');
    await expect(page.locator('.brand-wordmark-domain').first()).toHaveCSS('font-weight', '400');
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.screenshot({
      path: `artifacts/mobile/restored-home-${width}.png`,
    });
  });
}

test('desktop delivery keeps the incumbent control typography in cream and dark', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await page.locator('textarea').first().fill('# Protected controls');
  const trigger = page.locator('header .export-menu>summary');
  for (const appearance of ['cream', 'dark']) {
    if(await page.locator('html').getAttribute('data-appearance')!==appearance) { await page.getByRole('button',{name:/^Appearance:/}).click(); await page.getByRole('button',{name:appearance==='cream'?'Cream':'Dark green',exact:true}).click(); }
    const actual = await trigger.evaluate(node => {
      const style = getComputedStyle(node);
      return { family: style.fontFamily, size: style.fontSize, weight: style.fontWeight, lineHeight: style.lineHeight, tracking: style.letterSpacing };
    });
    expect(actual.family).toContain('JetBrains Mono');
    expect(actual).toMatchObject({ size: '11px', weight: '500', lineHeight: '16px', tracking: 'normal' });
  }
});

test('Mermaid XML fixes preserve the incumbent inherited diagram fonts', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await page.locator('textarea').first().fill('```mermaid\ngraph TD\nA[Draft] --> B[Document]\n```');
  await expect(page.locator('.mermaid-preview svg text').first()).toBeVisible();
  await expect(page.locator('.mermaid-preview svg text').first()).toHaveCSS('font-family', 'Newsreader, serif');
  const bodyFont = await page.locator('body').evaluate(node => getComputedStyle(node).fontFamily);
  await page.getByRole('button', { name: 'Inspect in Canvas Studio (Pan & Zoom)', exact: true }).click();
  await expect(page.getByRole('dialog', { name: 'Diagram Canvas Studio' }).locator('svg text').first()).toHaveCSS('font-family', bodyFont);
});


test('editor selection and caret remain legible in every app appearance', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  const editor = page.locator('textarea').first();
  await editor.fill('# Selection contrast');
  const appearanceButton = page.getByRole('button', { name: /^Appearance:/ });
  for (const mode of ['cream', 'dark', 'black']) {
    const current = await page.locator('html').getAttribute('data-appearance');
    if (current !== mode) {
      await appearanceButton.click();
      await page.getByRole('button', {
        name: mode === 'cream' ? 'Cream' : mode === 'dark' ? 'Dark green' : 'Black',
        exact: true,
      }).click();
    }
    const styles = await editor.evaluate((node) => {
      const selected = getComputedStyle(node, '::selection');
      return {
        caret: getComputedStyle(node).caretColor,
        selectionBackground: selected.backgroundColor,
        selectionColor: selected.color,
      };
    });
    expect(styles.caret).not.toBe('rgb(27, 28, 29)');
    expect(styles.selectionBackground).not.toBe('rgba(27, 28, 29, 0.14)');
    expect(styles.selectionColor).not.toBe('rgb(17, 24, 39)');
  }
});
