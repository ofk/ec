import { test, expect } from "@playwright/test";
test("extra audio can be played or read and a grade link lands at its level", async ({ page }) => {
  await page.goto("/units/L00-U03/");
  const example = page.locator("[data-extra-example]").first();
  await expect(example.getByText("Mia and Jo have a box.")).toBeHidden();
  await expect(example.locator("audio")).toHaveAttribute(
    "src",
    "/audio/L00-U03-phrase-audio-11.wav",
  );
  await example.locator("summary").click();
  await expect(example.getByText("Mia and Jo have a box.")).toBeVisible();
  await page.goto("/levels/L04/");
  await page.click('[data-level-status="L04"]');
  await expect(page).toHaveURL("/progress/#result-L04");
  await expect(page.locator("#result-L04 h3")).toBeInViewport();
});
