import { test, expect } from "@playwright/test";

test("legacy unversioned storage recovers Markdown when document metadata is missing", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.addInitScript(() => {
    localStorage.setItem("md-to-docs-storage", JSON.stringify({
      state: {
        markdown: "# Recovered legacy draft",
        activeDocumentId: "legacy-document",
        documents: [],
        snapshots: [],
      },
      version: 0,
    }));
  });

  await page.goto("/");
  await expect(page.locator("textarea").first()).toHaveValue("# Recovered legacy draft");
  await expect(page.locator(".workspace-sidebar-document")).toHaveCount(1);
});

test("an intentionally empty active draft does not revive stale document text", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.addInitScript(() => {
    localStorage.setItem("md-to-docs-storage", JSON.stringify({
      state: {
        markdown: "",
        activeDocumentId: "doc-empty",
        currentView: "workspace",
        documents: [{
          id: "doc-empty",
          title: "Empty draft",
          content: "stale content",
          createdAt: 1,
          updatedAt: 2,
        }],
        snapshots: [],
      },
      version: 0,
    }));
  });

  await page.goto("/");
  await expect(page.locator("textarea").first()).toHaveValue("");
  await expect(page.locator(".workspace-sidebar-document")).toHaveCount(1);
});

test("a stale active id preserves the latest non-empty draft during hydration", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.addInitScript(() => {
    localStorage.setItem("md-to-docs-storage", JSON.stringify({
      state: {
        markdown: "# Latest draft",
        activeDocumentId: "removed-document",
        currentView: "workspace",
        documents: [{
          id: "doc-kept",
          title: "Earlier copy",
          content: "# Older content",
          createdAt: 1,
          updatedAt: 2,
        }],
        snapshots: [],
      },
      version: 0,
    }));
  });

  await page.goto("/");
  await expect(page.locator("textarea").first()).toHaveValue("# Latest draft");
  await expect(page.locator(".workspace-sidebar-document")).toHaveCount(1);
});
