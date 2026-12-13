import { settingsFromEnv } from "../../tools/build-settings.ts";
import { test, expect } from "@playwright/test";
import { pathToFileURL } from "node:url";
import { readFileSync } from "node:fs";
const { edition, outputKey } = settingsFromEnv();
if (edition === "school") {
  test("offline inspection loads all audio and separates playback, editorial notes and released content", async ({
    page,
  }) => {
    const manifest = JSON.parse(readFileSync("generated/output-" + outputKey + ".json", "utf8"));
    expect(Object.keys(manifest.files).some((f) => f.includes("audit"))).toBe(false);
    const { counts } = JSON.parse(
      readFileSync("reports/" + outputKey + "/validation.json", "utf8"),
    );
    const audio = counts.audio + counts.levelAudio + counts.recapAudio;
    const texts = counts.lessons + counts.columns + counts.levelExams + counts.recapReviews;
    const external: string[] = [];
    page.on("request", (r) => {
      if (!r.url().startsWith("file:")) external.push(r.url());
    });
    await page.goto(pathToFileURL("generated/audit-" + outputKey + "/index.html").href);
    await expect(page.locator("#count")).toContainText("未点検 " + (audio + texts));
    const meta = await page.evaluate(() => {
      const rows = JSON.parse(document.getElementById("cases")!.textContent!);
      return rows.filter((row: { audio?: string }) => row.audio).length;
    });
    expect(meta).toBe(audio);
    await page.fill("#editor", "browser-fixture");
    await page.fill("#note", "テスト専用の操作。実際の点検結果には使用しない。");
    await page.check("#confirm");
    await expect(page.locator("#save")).toBeDisabled();
    await page.locator("#audio").evaluate((el: HTMLAudioElement) => {
      el.muted = true;
      return el.play();
    });
    await expect(page.locator("#save")).toBeEnabled();
    await page.click("#save");
    await expect(page.locator("#count")).toContainText("要修正 1");
    const [download] = await Promise.all([page.waitForEvent("download"), page.click("#export")]);
    const path = await download.path();
    await page.reload();
    await page.setInputFiles("#file", path);
    await expect(page.locator("#count")).toContainText("要修正 1");
    const data = JSON.parse(readFileSync(path, "utf8"));
    data.records[0].fingerprint = "0".repeat(64);
    await page.setInputFiles("#file", {
      name: "stale.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(data)),
    });
    await expect(page.locator("#notice")).toContainText("変更できません");
    await expect(page.locator("#count")).toContainText("要修正 1");
    await page.selectOption("#group", "段階試験の音声");
    await expect(page.locator("#number")).toHaveText("1 / 5");
    expect(external).toEqual([]);
  });
}
