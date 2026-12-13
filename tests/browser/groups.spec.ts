import { settingsFromEnv } from "../../tools/build-settings.ts";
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
const delivered = availableGroups(catalog);
test("course group delivery contains only the corresponding practice pages and audio", () => {
  const { files } = JSON.parse(
    readFileSync("generated/output-" + settingsFromEnv().outputKey + ".json", "utf8"),
  );
  const keys = delivered.filter((g) => g.key !== "school").map((g) => g.key);
  expect(
    Object.keys(files)
      .filter((f) => f.startsWith("audio/workshop-"))
      .sort(),
  ).toEqual(keys.flatMap((k) => [1, 2].map((n) => "audio/workshop-" + k + "-" + n + ".wav")));
  expect(
    Object.keys(files)
      .filter((f) => f.startsWith("groups/") && f.includes("/practice-"))
      .sort(),
  ).toEqual(
    keys.flatMap((k) => [1, 2].map((n) => "groups/" + k + "/practice-" + n + "/index.html")),
  );
});
for (const group of delivered) {
  test(
    "course group " + group.key + " ends with its own summary even after a skip",
    async ({ page }) => {
      await page.goto("/units/" + group.last + "/");
      page.once("dialog", (d) => d.accept());
      await page.locator("#skip").click();
      await page.locator("#after-skip").click();
      await expect(page).toHaveURL("/groups/" + group.key + "/");
      await expect(page.locator("[data-group-modes]")).toContainText("スキップ 1章");
      await expect(page.locator("[data-group-status]")).toContainText("未修了");
    },
  );
  if (group.key === "school") continue;
  test(
    "course group " + group.key + " supports a solo attempt, repair and unseen second case",
    async ({ page }) => {
      const url = "/groups/" + group.key + "/";
      await page.setViewportSize({ width: 320, height: 740 });
      await page.goto("/units/" + group.last + "/#review");
      await page.locator("[data-retry-link]").click();
      await page.locator(":target [data-retry] summary").click();
      await page.locator(":target [data-retry] a").click();
      await page.locator('a[href="' + url + '#practice"]').click();
      await page.getByText("初回の実習を始める").click();
      for (const n of [1, 2]) {
        await expect(page).toHaveURL(url + "practice-" + n + "/");
        await expect(page.locator("audio")).toHaveAttribute(
          "src",
          "/audio/workshop-" + group.key + "-" + n + ".wav",
        );
        await expect(page.locator("[data-follow-up] p").first()).toBeHidden();
        await page.locator("[data-transcript] summary").click();
        await expect(page.locator("[data-transcript] p").first()).toBeVisible();
        await page.locator("[data-follow-up] summary").click();
        await expect(page.locator("[data-model]")).toHaveCount(4);
        await expect(page.locator("[data-model][open]")).toHaveCount(0);
        await page.locator("[data-model=speaking] summary").click();
        await expect(page.locator("[data-model=speaking] p[lang=en]").last()).toBeVisible();
        await expect(page.locator("[data-repair]")).toHaveCount(4);
        await page.locator("[data-repair=listening] summary").click();
        await page.locator("[data-repair=listening] a").click();
        await expect(page.locator(":target audio")).toBeVisible();
        await page.goBack();
        if (n === 1) await page.getByText("翌週に開く別の事例").click();
      }
      await page.locator("main .primary").click();
      await expect(page).toHaveURL(url + "#steps");
      await expect(page.locator("[data-group-status]")).toContainText("未修了");
    },
  );
}
