import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import { type Catalog } from "../../src/lib/progress.ts";
import { availableGroups, cardScope } from "../../src/lib/groups.ts";
const catalog: Catalog = JSON.parse(readFileSync("generated/progress-catalog.json", "utf8"));
for (const group of availableGroups(catalog)) {
  const url = "/groups/" + group.key + "/";
  test(
    "course group " + group.key + " links the final reflection, recap, skills and scoped cards",
    async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 740 });
      await page.goto("/units/" + group.last + "/#review");
      await page.locator('a[href="/recap/' + group.id + '/"]').click();
      await page.locator('main a[href="' + url + '"]').click();
      await expect(page).toHaveURL(url);
      await expect(page.locator("[data-group-status]")).toContainText("未修了");
      await expect(page.locator("[data-group-next]")).toHaveAttribute(
        "href",
        "/units/" + group.levels[0] + "-U01/",
      );
      await expect(page.locator("[data-chapter]")).toHaveCount(group.levels.length * 12);
      await page.locator('a[href="/cards/?scope=' + group.key + '"]').click();
      await expect(page.locator("#card-scope")).toHaveValue(group.key);
      const cards = [...cardScope(catalog, group.key)];
      await expect(page.locator("[data-card]:visible")).toHaveAttribute("data-card", cards[0]);
      await page.locator("[data-card]:visible summary").click();
      await page.locator("[data-card]:visible [data-ok=yes]").click();
      await page.reload();
      await expect(page.locator("[data-card]:visible")).toHaveAttribute("data-card", cards[1]);
      await page.goto(url);
      await page.locator("main details summary").first().click();
      await page.locator("[data-chapter]").first().getByText("聞く", { exact: true }).click();
      const block = page.locator("[data-block]:target");
      await block.locator("[data-transcript] summary").click();
      await expect(block.locator("[data-transcript] p")).toBeVisible();
      await expect(block.locator("details strong")).toBeHidden();
    },
  );
}
