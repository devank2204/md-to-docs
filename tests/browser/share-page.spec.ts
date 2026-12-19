import { test, expect } from '@playwright/test';

for (const width of [375, 768, 1440]) {
  test(`public share route is a read-only unavailable state at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/s/example-share-token');
    await expect(page.getByRole('heading', { name: 'Public sharing is not connected yet' })).toBeVisible();
    await expect(page.getByText('No document content has been loaded.')).toBeVisible();
    await expect(page.getByText('Shared document · Read only')).toBeVisible();
    await expect(page.locator('textarea')).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'Open MDToDocs' })).toHaveAttribute('href', '/');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
}
