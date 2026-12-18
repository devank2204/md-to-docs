import { test, expect } from "@playwright/test";

test("workspace warns when local persistence fails and clears after a successful retry", async ({ page }) => {
  await page.addInitScript(() => {
    const originalSetItem = Storage.prototype.setItem;
    (window as typeof window & { __blockStorageWrites?: boolean }).__blockStorageWrites = true;
    Storage.prototype.setItem = function (key: string, value: string) {
      if ((window as typeof window & { __blockStorageWrites?: boolean }).__blockStorageWrites && key === "md-to-docs-storage") {
        throw new DOMException("Storage quota exceeded", "QuotaExceededError");
      }
      return originalSetItem.call(this, key, value);
    };
  });

  await page.goto("/");
  await page.locator('textarea[aria-label="Markdown text"]').fill("# Unsaved draft");

  const warning = page.getByRole("status").filter({ hasText: "Changes aren’t being saved on this device." });
  await expect(warning).toBeVisible();
  await expect(page.locator('textarea[aria-label="Markdown text"]')).toHaveValue("# Unsaved draft");

  await page.evaluate(() => {
    (window as typeof window & { __blockStorageWrites?: boolean }).__blockStorageWrites = false;
  });
  await page.locator('textarea[aria-label="Markdown text"]').fill("# Saved after retry");

  await expect(warning).toHaveCount(0);
  await expect(page.locator('textarea[aria-label="Markdown text"]')).toHaveValue("# Saved after retry");
});
