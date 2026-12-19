import { test, expect } from "@playwright/test";

test("desktop converts CSV paste into a Markdown table and supports undo", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");

  const editor = page.locator("[data-source-editor]").first();
  await editor.fill("# Paste test\n\n");
  await editor.evaluate((element) => {
    const clipboard = new DataTransfer();
    clipboard.setData("text/plain", "Name,Role\nAsha,Engineer\nRavi,PM");
    element.dispatchEvent(new ClipboardEvent("paste", {
      bubbles: true,
      cancelable: true,
      clipboardData: clipboard,
    }));
  });

  await expect(editor).toHaveValue(/\| Name\s+\| Role\s+\|/);
  await expect(page.getByRole("status").filter({ hasText: "Pasted a 3 × 2 table" })).toBeVisible();
  await page.getByRole("button", { name: "Undo", exact: true }).click();
  await expect(editor).toHaveValue("# Paste test\n\n");
});

test("mobile converts HTML table paste to text without retaining pasted markup", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");

  const editor = page.locator("[data-source-editor]").first();
  await editor.fill("# Mobile paste test\n\n");
  await editor.evaluate((element) => {
    const clipboard = new DataTransfer();
    clipboard.setData("text/plain", "Name\tRole\nAsha\tEngineer\nRavi\tPM");
    clipboard.setData("text/html", '<table><thead><tr><th>Name</th><th>Role</th></tr></thead><tbody><tr><td>Asha</td><td><img src=x onerror=alert(1)>Engineer</td></tr><tr><td>Ravi</td><td>PM</td></tr></tbody></table>');
    element.dispatchEvent(new ClipboardEvent("paste", {
      bubbles: true,
      cancelable: true,
      clipboardData: clipboard,
    }));
  });

  await expect(editor).toHaveValue(/\| Name\s+\| Role\s+\|/);
  await expect(editor).toHaveValue(/Engineer/);
  await expect(editor).not.toHaveValue(/onerror|alert\(1\)/);
  await expect(page.getByRole("status").filter({ hasText: "Pasted a 3 × 2 table" })).toBeVisible();
});
