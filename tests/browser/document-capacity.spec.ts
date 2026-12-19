import { test, expect } from "@playwright/test";

test("local workspace creates and duplicates more than five documents", async ({ page }) => {
  await page.goto("/");
  await page.locator("textarea").first().fill("# First document");
  const create = page.getByRole("button", { name: "Create New Document", exact: true });
  for (let index = 0; index < 6; index += 1) {
    await create.click();
  }
  const documentRows = page.locator(".workspace-sidebar-document");
  await expect(documentRows).toHaveCount(7);
  await expect(page.getByText("Make room for this document")).toHaveCount(0);

  const firstRow = documentRows.first();
  await firstRow.getByRole("button", { name: /More actions for/ }).click();
  await page.getByRole("button", { name: "Duplicate", exact: true }).click();
  await expect(documentRows).toHaveCount(8);
  await expect(page.getByText("Make room for this document")).toHaveCount(0);
});
