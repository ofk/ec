import { test, expect, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { key, empty, type Catalog } from "../../src/lib/progress.ts";
import { settingsFromEnv } from "../../tools/build-settings.ts";
const { profile, edition, outputKey } = settingsFromEnv();
const manifest = JSON.parse(readFileSync("generated/output-" + outputKey + ".json", "utf8"));
const unit = "/units/L00-U01/";
const exam = "/exam/L00-U01/";
const column = unit + "#retrieve-after-success";
const bodyText = "四条件を設けました";
async function result(page: Page, mode = "qualification") {
  await page.goto(exam);
  await page.selectOption("#mode", mode);
  const raw = await page.inputValue("#prompt");
  const data = JSON.parse(raw.split("\n").find((l) => l.startsWith('{"schemaVersion"'))!);
  for (const item of data.items) item.earned = 4;
  return data;
}
async function submit(page: Page, data: unknown, save = true) {
  await page.fill("#result", JSON.stringify(data));
  await page.click("#calc");
  if (save) await page.click("#save");
}
async function followColumnLink(page: Page) {
  await page.getByRole("link", { name: "章に戻る・コラムを読む" }).click();
  await expect(page).toHaveURL(unit + "#review");
  const heading = page.getByRole("heading", { name: "振り返り", exact: true });
  await expect(heading).toBeInViewport({ ratio: 1 });
  await expect(heading).toBeFocused();
  await expect(page.locator("#columns")).toBeInViewport();
}
const snapshot = (page: Page) => page.evaluate((k) => localStorage.getItem(k), key);
const routes = Object.keys(manifest.files).filter((f) => f.endsWith("index.html"));
test("output includes home, lesson and word pages", () => {
  if (edition === "school") {
    expect(routes.filter((r) => r.startsWith("levels/"))).toHaveLength(5);
    expect(routes.filter((r) => r.startsWith("units/"))).toHaveLength(60);
    expect(routes.filter((r) => r.startsWith("exam/"))).toHaveLength(60);
    expect(routes.some((r) => /L0[5-9]/.test(r))).toBe(false);
  }
  expect(manifest).toMatchObject({ profile, edition });
  expect(routes).toContain("index.html");
  expect(routes).toContain("units/L00-U01/index.html");
  expect(routes.some((r) => r.startsWith("words/") && r !== "words/index.html")).toBe(true);
});
for (const width of [320, 390, 1280]) {
  for (let start = 0; start < routes.length; start += 150) {
    const group = routes.slice(start, start + 150);
    test(
      "static routes, text zoom and no external dependencies " +
        width +
        " " +
        (start + 1) +
        "–" +
        (start + group.length),
      async ({ page }) => {
        const errors: string[] = [];
        page.on("pageerror", (e) => errors.push(e.message));
        page.on("request", (r) => {
          if (!r.url().startsWith("http://127.0.0.1:4387/")) errors.push(r.url());
        });
        await page.setViewportSize({ width, height: 800 });
        for (const file of group) {
          const url = "/" + file.replace("index.html", "");
          expect((await page.goto(url))?.status()).toBe(200);
          if (edition === "preview")
            await expect(page.locator("header")).toContainText("開発プレビュー");
          await expect(page.locator("h1")).toHaveCount(1);
          for (const size of [100, 150]) {
            const overflow = await page.evaluate((percent) => {
              document.documentElement.style.fontSize = percent + "%";
              return document.documentElement.scrollWidth - innerWidth;
            }, size);
            expect(overflow, url + " " + size).toBeLessThanOrEqual(0);
          }
          if (url === "/" && width === 390) await page.screenshot({ path: "generated/home.png" });
        }
        expect(errors).toEqual([]);
      },
    );
  }
}
test("reading, practice and incomplete evaluations stay locked", async ({ page }) => {
  await page.goto(column);
  await expect(page.locator("[data-required] details")).toHaveCount(0);
  await page.click("#read");
  await expect(page.locator("#read")).toHaveText("既読を取り消す");
  await page.goto("/");
  await expect(page.locator("#resume")).toHaveText("続きから読む");
  await submit(page, await result(page, "practice"));
  const data = await result(page);
  await submit(page, { ...data, passed: true }, false);
  await expect(page.locator("#save")).toBeHidden();
  await expect(page.locator("#score")).toContainText("取り込めません");
  data.items[6].earned = null;
  await submit(page, data);
  await expect(page.locator("#score")).toContainText("未評価");
  await page.goto(column);
  await expect(page.locator("[data-required] details")).toHaveCount(0);
  await expect(page.locator("[data-status]")).toHaveText("未合格");
  await page.goto("/columns/");
  expect(await page.content()).not.toContain(bodyText);
});
test("qualification, no column state, reload, history and restore", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 760 });
  const data = await result(page);
  await page.click("#retry");
  await submit(page, data, false);
  await expect(page.locator("#save")).toBeHidden();
  await submit(page, await result(page));
  await followColumnLink(page);
  await page.goto(column);
  const details = page.locator("#retrieve-after-success details");
  const other = page.locator("#names-in-dialogue details");
  await expect(page.locator("[data-required] details")).toHaveCount(2);
  await expect(details).toHaveCount(1);
  await expect(details).not.toHaveAttribute("open", "");
  await expect(page.locator("[data-status]")).toHaveText("章合格");
  const before = await snapshot(page);
  await details.locator("summary").click();
  await expect(details).toContainText(bodyText);
  await other.locator("summary").click();
  await expect(page.locator("[data-required] details[open]")).toHaveCount(2);
  expect(await snapshot(page)).toBe(before);
  expect(await page.evaluate(() => sessionStorage.length)).toBe(0);
  await page.reload();
  await expect(page.locator("[data-required] details[open]")).toHaveCount(0);
  await expect(details).not.toHaveAttribute("open", "");
  await details.locator("summary").click();
  await page.goto("/progress/");
  await page.goBack();
  await expect(details).not.toHaveAttribute("open", "");
  await page.goto("/progress/");
  await expect(page.locator("#history")).toContainText("章合格");
  await page.click("#export");
  const backup = await page.inputValue("#backup-text");
  expect(backup).not.toContain("retrieve-after-success");
  await page.fill("#backup-text", backup.replace('"schemaVersion":1', '"schemaVersion":0'));
  await page.click("#inspect");
  await expect(page.locator("#replace")).toBeHidden();
  await page.evaluate((k) => localStorage.setItem(k, "{bad"), key);
  await page.goto(column);
  await expect(page.locator("#warning")).toBeVisible();
  await expect(details).toHaveCount(0);
  await page.goto("/progress/");
  await page.fill("#backup-text", backup);
  await page.click("#inspect");
  await page.click("#replace");
  await page.goto(column);
  await expect(details).toHaveCount(1);
  await page.goto("/");
  await expect(page.locator("main")).toContainText("内部修了済みの段階はありません");
});
test("confirm or cancel a skip and undo it on the exam screen", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 760 });
  await page.goto(unit);
  page.once("dialog", (d) => d.dismiss());
  await page.click("#skip");
  await expect(page.locator("[data-status]")).toHaveText("未合格");
  page.once("dialog", (d) => d.accept());
  await page.click("#skip");
  await expect(page.locator("[data-status]")).toHaveText("章合格（スキップ）");
  await expect(page.locator("#read")).toHaveText("既読にする");
  await page.getByText("発展コラムへ", { exact: true }).click();
  await expect(page.locator("[data-required] details")).toHaveCount(2);
  await page.reload();
  await expect(page.locator("[data-required] details")).toHaveCount(2);
  await expect(page.locator("[data-required] details[open]")).toHaveCount(0);
  await page.goto("/");
  await expect(page.locator("#count")).toHaveText("1 章合格");
  await page.goto("/progress/");
  await expect(page.locator("#history")).toContainText("章試験をスキップ（採点なし）");
  await page.click("#export");
  const saved = JSON.parse(await page.inputValue("#backup-text"));
  expect(saved.attempts).toHaveLength(0);
  expect(saved.skips).toHaveLength(1);
  await page.goto(exam);
  await page.getByText("スキップを取り消す", { exact: true }).click();
  await expect(page.locator("[data-status]")).toHaveText("未合格");
  await page.goto(unit);
  await expect(page.locator("[data-required] details")).toHaveCount(0);
});
test("written mode offers a text-only pass without crediting voice or starting retention", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 760 });
  await page.goto(unit);
  await page.getByText("音声なしで章試験を受ける").click();
  await expect(page.locator("#mode")).toHaveValue("written");
  await expect(page.locator("#written-guide")).toBeVisible();
  await expect(page.locator("#standard-guide")).toBeHidden();
  const data = await result(page, "written");
  expect(data.method).toBe("text-ai");
  expect(data.items).toHaveLength(10);
  expect(await page.inputValue("#prompt")).not.toMatch(/speaking|listening|audio-ai/);
  await submit(page, data, false);
  await expect(page.locator("#score")).toContainText("40 / 50");
  await expect(page.locator("#score")).toContainText("聞 未評価");
  await expect(page.locator("#score")).toContainText("話 未評価");
  await expect(page.locator("[data-status]")).toHaveText("未合格");
  await page.click("#save");
  await expect(page.locator("[data-status]")).toHaveText("章合格（音声なし）");
  await expect(page.locator("#skip")).toBeHidden();
  await followColumnLink(page);
  await expect(page.locator("[data-required] details")).toHaveCount(2);
  await expect(page.locator("[data-required] details[open]")).toHaveCount(0);
  await page.goto("/progress/");
  await expect(page.locator("#history")).toContainText("進級（音声なし）");
  await expect(page.locator("#history")).not.toContainText("7日後");
  await page.click("#export");
  const backup = await page.inputValue("#backup-text");
  await page.evaluate((k) => localStorage.removeItem(k), key);
  await page.reload();
  await page.fill("#backup-text", backup);
  await page.click("#inspect");
  await page.click("#replace");
  await page.goto("/");
  await expect(page.locator("#count")).toHaveText("1 章合格");
  await page.goto(unit);
  await expect(page.locator("[data-status]")).toHaveText("章合格（音声なし）");
});
test("mode changes clear unsaved results and reject responses from a different exam", async ({
  page,
}) => {
  const data = await result(page, "written");
  await submit(page, data, false);
  await expect(page.locator("#save")).toBeVisible();
  await page.selectOption("#mode", "qualification");
  await expect(page.locator("#save")).toBeHidden();
  await expect(page.locator("#result")).toHaveValue("");
  await expect(page.locator("#standard-guide")).toBeVisible();
  await submit(page, data, false);
  await expect(page.locator("#score")).toContainText("全20問");
  await page.selectOption("#mode", "written");
  await submit(page, data, false);
  await expect(page.locator("#score")).toContainText("全10問");
  await expect(page.locator("#save")).toBeHidden();
  const below = await result(page, "written");
  below.items[0].earned = 3;
  await submit(page, below);
  await expect(page.locator("#score")).toContainText("39 / 50");
  await expect(page.locator("[data-status]")).toHaveText("未合格");
  await expect(page.getByRole("link", { name: "章を復習する" })).toHaveAttribute("href", unit);
  await page.goto(column);
  await expect(page.locator("[data-required] details")).toHaveCount(0);
});
test("audio, recall and next local day", async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 11, 13, 12));
  await page.goto(unit);
  const ok = await page
    .locator("audio")
    .first()
    .evaluate(async (node: HTMLAudioElement) => {
      await node.play();
      node.pause();
      return node.duration > 0;
    });
  expect(ok).toBe(true);
  await page.goto("/cards/");
  await page.locator("[data-card]:visible summary").click();
  await page.locator("[data-card]:visible [data-ok=yes]").click();
  await page.goto("/");
  await expect(page.locator("#due")).toHaveText("復習 0 枚");
  await page.clock.setFixedTime(new Date(2026, 11, 14, 12));
  await page.reload();
  await expect(page.locator("#due")).toHaveText("復習 1 枚");
});
test("copy fallback, qualification vs school and external records", async ({ page }) => {
  await page.addInitScript(() =>
    Object.defineProperty(navigator, "clipboard", { value: undefined }),
  );
  await page.goto(exam);
  await page.click("#copy");
  await expect(page.locator("#copy-status")).toContainText("手動");
  await page.goto("/course/");
  await expect(page.locator("main")).toContainText("英検5・4級は公式の CEFR 算出範囲外");
  await expect(page.locator("section").nth(2)).toContainText("運用目標");
  await expect(page.locator("section").nth(4)).toContainText("履修範囲");
  await page.goto("/progress/");
  for (const [name, value] of Object.entries({
    day: "2026-12-13",
    name: "記録テスト",
    skill: "読解",
    score: "70",
  }))
    await page.fill("[name=" + name + "]", value);
  await page.click("#external-form button");
  await expect(page.locator("#external")).toContainText("記録テスト");
  await expect(page.locator("#history")).toContainText("未合格");
});
test("no JavaScript", async ({ browser }) => {
  const page = await browser.newPage({ javaScriptEnabled: false });
  await page.goto("http://127.0.0.1:4387" + column);
  await expect(page.locator("[data-lock]")).toHaveCount(2);
  await expect(page.locator("[data-lock]").first()).toBeVisible();
  await expect(page.locator("[data-required] details")).toHaveCount(0);
  await page.close();
});

test("delayed score cannot revoke mastery and is not credited early", async ({ page }) => {
  const start = Date.parse("2026-12-01T01:00:00Z");
  await page.clock.setFixedTime(new Date(start));
  await page.addInitScript(() =>
    Object.defineProperty(navigator, "clipboard", {
      value: {
        writeText: async (t: string) => {
          if (!t.includes("assessmentId")) throw Error("prompt");
        },
      },
    }),
  );
  const data = await result(page);
  await page.click("#copy");
  await expect(page.locator("#copy-status")).toHaveText("コピーしました。");
  await submit(page, data);
  await submit(page, await result(page, "retention"));
  await page.goto("/progress/");
  await expect(page.locator("#history")).toContainText("7日後　予定");
  await page.clock.setFixedTime(new Date(start + 7 * 86400000));
  await page.reload();
  await page.getByText("定着を確認する").click();
  await expect(page.locator("#mode")).toHaveValue("retention");
  const later = await result(page, "retention");
  for (const item of later.items) item.earned = 1;
  await submit(page, later);
  await page.goto("/progress/");
  await expect(page.locator("#history")).toContainText("7日後　要再練習");
  await expect(page.locator("#history")).toContainText("30日後　予定");
  await page.goto(unit);
  await expect(page.locator("[data-required] details")).toHaveCount(2);
});
test("storage unavailable keeps the text readable and the gate closed", async ({ page }) => {
  await page.addInitScript(() =>
    Object.defineProperty(window, "localStorage", {
      get() {
        throw Error("unavailable");
      },
    }),
  );
  await page.goto(column);
  await expect(page.locator("#warning")).toBeVisible();
  await expect(page.locator("[data-required] details")).toHaveCount(0);
  await expect(page.locator("article h1")).toBeVisible();
});

test("the plural history stays closed until chapter credit and closes on reload", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 780 });
  await page.goto("/units/L00-U08/");
  const history = page.locator('[id="L00-U08.history"] details');
  await expect(history).toHaveCount(0);
  page.once("dialog", (dialog) => dialog.accept());
  await page.click("#skip");
  await expect(history).toHaveCount(1);
  await expect(history).not.toHaveAttribute("open", "");
  // Scrolling through lessons can update the last practice block. Isolate column actions.
  await page.evaluate(() => {
    document.documentElement.style.fontSize = "150%";
  });
  await history.evaluate((el) => el.scrollIntoView({ behavior: "instant", block: "center" }));
  await expect(history.locator("summary")).toBeInViewport();
  await page.evaluate(
    () =>
      new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      ),
  );
  const before = await snapshot(page);
  await history.locator("summary").click();
  await expect(history).toContainText("footes");
  await expect(history).toContainText("bēc");
  await expect(history).toContainText("stānas");
  await expect(history).toContainText("fōtiz");
  await history.locator("h4").scrollIntoViewIfNeeded();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
  ).toBeLessThanOrEqual(0);
  expect(await snapshot(page)).toEqual(before);
  await page.reload();
  await expect(history).not.toHaveAttribute("open", "");
});

const recordings = Object.keys(manifest.files).filter((f) => f.endsWith(".wav"));
test("the learner can resume a scene midway through a long explanation", async ({ page }) => {
  const id = "L02-U06.usage.community";
  const href = "/units/L02-U06/#" + id;
  await page.setViewportSize({ width: 390, height: 780 });
  await page.goto("/units/L02-U06/");
  await expect(page.locator("body")).not.toHaveAttribute("data-catalog");
  await page.locator('[data-block="' + id + '"]').evaluate((el) => el.scrollIntoView());
  await expect
    .poll(async () => JSON.parse((await snapshot(page)) ?? "{}").visits?.[0]?.block)
    .toBe(id);
  await page.goto("/");
  await expect(page.locator("#resume")).toHaveAttribute("href", href);
  await page.click("#resume");
  await expect(page).toHaveURL(href);
  await expect(page.locator('[data-block="' + id + '"] h3')).toBeInViewport();
  await expect(page.locator("[data-required] details")).toHaveCount(0);
});
test("vocabulary entries retain their rank IDs and show natural spelling", async ({ page }) => {
  await page.goto("/words/L02-U06.scene.TRUE/");
  await expect(page.locator("h1")).toHaveText("true");
  await page.goto("/units/L02-U06/");
  await expect(page.locator("a[href='/words/L02-U06.scene.TRUE/']")).toHaveText("true");
  await expect(page.getByText("見ずに思い出す", { exact: true }).first()).toBeVisible();
});
for (let start = 0; start < recordings.length; start += 150) {
  const group = recordings.slice(start, start + 150);
  test(
    "browser decodes non-silent local recordings " + (start + 1) + "–" + (start + group.length),
    async ({ page }) => {
      await page.goto("/");
      const failed = await page.evaluate(async (names) => {
        const ctx = new OfflineAudioContext(1, 1, 22050);
        const errors: string[] = [];
        async function decode(name: string) {
          try {
            const res = await fetch("/" + name);
            const audio = await ctx.decodeAudioData(await res.arrayBuffer());
            if (
              !res.ok ||
              !Number.isFinite(audio.duration) ||
              audio.duration <= 0 ||
              !audio.getChannelData(0).some((v) => Math.abs(v) > 0.001)
            )
              errors.push(name);
          } catch {
            errors.push(name);
          }
        }
        for (let i = 0; i < names.length; i += 6)
          await Promise.all(names.slice(i, i + 6).map(decode));
        return errors;
      }, group);
      expect(failed).toEqual([]);
    },
  );
}
test("save and cancel an examiner sheet without awarding chapter or school credit", async ({
  page,
}) => {
  const blank = JSON.parse(
    readFileSync("generated/finals-" + outputKey + "/final-L00/marks.json", "utf8"),
  );
  await page.goto("/progress/");
  await page.locator("#record-final summary").click();
  await page.fill("#exam-sheet", JSON.stringify(blank));
  await page.click("#check-sheet");
  await expect(page.locator("#save-sheet")).toBeHidden();
  const result = {
    ...blank,
    reading: [5, 5, 5, 0, 5],
    listening: [5, 5, 5, 5, 0],
    writing: [4, 4, 4, 4, 4],
    speaking: [4, 4, 4, 4, 4],
  };
  await page.fill("#reading-time", "45");
  await page.fill("#exam-sheet", JSON.stringify(result));
  await page.click("#check-sheet");
  await expect(page.locator("#sheet-score")).toContainText("80/100");
  await expect(page.locator("#result-L00")).toContainText("未受験");
  await page.click("#save-sheet");
  await page.reload();
  await expect(page.locator("#result-L00")).toContainText("0/12章合格 · 段階試験合格");
  await expect(page.locator("#result-L00")).toContainText("初見読解 45秒");
  await expect(page.locator("#school-result")).toContainText("未修了");
  await page.click("#export");
  expect(JSON.parse(await page.inputValue("#backup-text")).finals).toHaveLength(1);
  await page.goto(column);
  await expect(page.locator("[data-required] details")).toHaveCount(0);
  await page.goto("/progress/");
  page.once("dialog", (d) => d.accept());
  await page.locator("#result-L00 button").first().click();
  await expect(page.locator("#result-L00")).toContainText("段階試験未受験");
});
test("recap offers silent retrieval and links back to the right sense and the current lesson", async ({
  page,
}) => {
  await page.goto("/units/L00-U03/");
  await page.getByRole("link", { name: /前の章の語彙/ }).click();
  await expect(page).toHaveURL("/recap/L00-U03/");
  const card = page.locator('[data-recap="L00-U02.recap.1"]');
  await expect(card.locator("audio")).toHaveAttribute("preload", "none");
  await expect(card.getByText("A pen for Max.", { exact: true })).toBeHidden();
  await card.getByText("日本語の手がかり").click();
  await expect(card.getByText("マックス用のペンが一本。").first()).toBeVisible();
  await expect(card.getByText("A pen for Max.", { exact: true })).toBeHidden();
  await card.getByText("英文と語義を確認する").click();
  await expect(card.getByText("A pen for Max.", { exact: true })).toBeVisible();
  await expect(card.locator("a").first()).toHaveAttribute("href", "/words/pen.ink/");
  await page.getByRole("link", { name: "L00-U03 の振り返りへ" }).click();
  await expect(page).toHaveURL("/units/L00-U03/#review");
  await expect(page.locator("[data-required] details")).toHaveCount(0);
});
test("a new insight remains locked via a direct link and opens only after chapter credit", async ({
  page,
}) => {
  await page.goto("/units/L00-U02/#L00-U02.insight");
  const column = page.locator('[id="L00-U02.insight"]');
  await expect(column.locator("details")).toHaveCount(0);
  await expect(column.locator("[data-lock]")).toBeVisible();
  page.once("dialog", (d) => d.accept());
  await page.click("#skip");
  await expect(column.locator("details")).not.toHaveAttribute("open", "");
  await column.locator("summary").click();
  await expect(column.getByText("根拠と限界")).toBeVisible();
  await page.reload();
  await expect(column.locator("summary")).toBeVisible();
  await expect(column.getByText("根拠と限界")).toBeHidden();
});
test("study minutes survive reload without chapter credit, duplicate records or implicit baselines", async ({
  page,
}) => {
  await page.goto("/progress/");
  await page.click("#study summary");
  await page.fill("#study-minutes", "18");
  await page.selectOption("#study-prior", "見覚えがある");
  await page.click("#study-form button");
  await expect(page.locator("#study-total")).toContainText("18分");
  await page.fill("#study-minutes", "4");
  await page.click("#study-form button");
  await expect(page.locator("#study-notice")).toContainText("1件");
  await page.reload();
  await page.click("#study summary");
  await expect(page.locator("#study-log")).toContainText("見覚えがある");
  await expect(page.locator("#school-result")).toContainText("0/142");
  page.once("dialog", (d) => d.accept());
  await page.click("#study-log button");
  await expect(page.locator("#study-total")).toHaveText("未記録");
});
if (edition === "school") {
  test("the last review stays in school and returns to the final reflection", async ({ page }) => {
    expect(routes.filter((r) => r.startsWith("recap/"))).toHaveLength(60);
    await page.goto("/units/L04-U12/#review");
    await page.getByRole("link", { name: "学校課程の総復習へ" }).click();
    await expect(page).toHaveURL("/recap/school-end/");
    await expect(page.locator("[data-recap^='L04-U12.']").first()).toBeVisible();
    await expect(page.locator("[data-recap] details[open]")).toHaveCount(0);
    await page.getByRole("link", { name: "← 最終章の振り返り" }).click();
    await expect(page).toHaveURL("/units/L04-U12/#review");
  });
}
const editionLevels = { course: 10, preview: 0, school: 5, b1: 7, b2: 9 }[edition];
if (editionLevels > 0) {
  for (const [last, end] of [
    ["L06-U12", "b1-end"],
    ["L08-U12", "b2-end"],
    ["L09-U12", "c1-end"],
  ]) {
    if (Number(last[2]) >= editionLevels) continue;
    test("the cumulative review at " + last + " stays inside the group", async ({ page }) => {
      const review = "/units/" + last + "/#review";
      await page.goto(review);
      await page.locator('a[href="/recap/' + end + '/"]').click();
      await expect(page).toHaveURL("/recap/" + end + "/");
      await expect(page.locator('[data-recap^="' + last + '."]').first()).toBeVisible();
      await expect(page.locator("[data-recap] details[open]")).toHaveCount(0);
      await page.getByRole("link", { name: "← 最終章の振り返り" }).click();
      await expect(page).toHaveURL(review);
    });
  }
  test("restoring all assessed chapters and graded exams completes every included level without reading columns", async ({
    page,
  }) => {
    const catalog = JSON.parse(readFileSync("generated/progress-catalog.json", "utf8")) as Catalog;
    expect(catalog.rules).toHaveLength(editionLevels * 12);
    expect(catalog.finals).toHaveLength(editionLevels);
    for (const prefix of ["units/", "exam/"])
      expect(routes.filter((r) => r.startsWith(prefix))).toHaveLength(editionLevels * 12);
    const state = empty(catalog);
    state.attempts = catalog.rules.map((r) => ({
      assessmentId: r.exam,
      attemptId: crypto.randomUUID(),
      mode: "qualification",
      method: "audio-ai",
      scores: Array(20).fill(4),
      at: "2026-01-01T00:00:00.000Z",
    }));
    state.finals = catalog.finals!.map((k) => ({
      day: "2026-01-02",
      minutes: null,
      sheet: {
        ...k,
        reading: [5, 5, 5, 5, 0],
        listening: [5, 5, 5, 5, 0],
        speaking: [4, 4, 4, 4, 4],
        writing: [4, 4, 4, 4, 4],
      },
    }));
    await page.goto("/progress/");
    await page.fill("#backup-text", JSON.stringify(state));
    await page.click("#inspect");
    await page.click("#replace");
    await expect(page.locator("#school-result")).toContainText("義務教育の英語範囲を修了");
    await expect(page.locator("#school-result")).toContainText("142/142");
    for (let i = 0; i < editionLevels; i++)
      await expect(page.locator("#result-L0" + i)).toContainText("修了（内部評価）");
    await expect(page.locator("#unassessed")).toBeHidden();
    await page.goto("/");
    await expect(page.locator("#milestone")).toContainText("義務教育の英語範囲を修了");
    await page.goto("/units/L04-U12/#columns");
    await expect(page.locator("[data-required] details")).toHaveCount(2);
    await expect(page.locator("[data-required] details[open]")).toHaveCount(0);
  });
}
if (edition !== "school") {
  test("upper course mobile repair opens the earlier explanation and returns for a fresh task", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 740 });
    await page.goto("/units/L05-U01/#review");
    await expect(page.locator("#review")).toBeInViewport();
    await page.getByRole("link", { name: "L04-U08 の解説を復習" }).click();
    await expect(page.locator("#L04-U08-explanation")).toBeInViewport();
    await page.goBack();
    await page.getByRole("link", { name: "別の場面で試す" }).click();
    await expect(page.locator("#L05-U01-transfer")).toBeInViewport();
    const col = page.locator('[id="L05-U01.column.1"]');
    await expect(col.locator("[data-lock]")).toBeVisible();
    page.once("dialog", (d) => d.accept());
    await page.click("#skip");
    await col.locator("summary").click();
    await expect(col.getByText("根拠と限界")).toBeVisible();
    await page.reload();
    await expect(col.getByText("根拠と限界")).toBeHidden();
    await expect(page.locator("article")).toHaveJSProperty(
      "scrollWidth",
      await page.locator("article").evaluate((el) => el.clientWidth),
    );
  });
}
if (edition !== "school") {
  test("upper course mixes prior vocabulary and links each review back to its receiving unit", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 740 });
    await page.goto("/units/L05-U03/#review");
    await page.getByRole("link", { name: /前の章の語彙を使う/ }).click();
    await expect(page).toHaveURL("/recap/L05-U03/");
    for (const id of ["L05-U01", "L05-U02"]) {
      const review = page.locator('[data-recap^="' + id + '."]').first();
      await expect(review).toBeVisible();
      await expect(review.locator("audio")).toHaveAttribute("controls", "");
      await review.getByText("英文と語義を確認する").click();
      await expect(review.getByRole("link", { name: id + " の例に戻る" })).toHaveAttribute(
        "href",
        "/units/" + id + "/",
      );
    }
    await page.getByRole("link", { name: /← L05-U03/ }).click();
    await expect(page.locator("#review")).toBeInViewport();
  });
}
if (routes.includes("units/L06-U05/index.html")) {
  test("upper course paragraph break is visible in the worked writing answer", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 740 });
    await page.goto("/units/L06-U05/#L06-U05-writing");
    await page.locator("#L06-U05-writing summary").click();
    const answer = page.locator("#L06-U05-writing strong");
    await expect(answer).toHaveCSS("white-space", "pre-line");
    expect(await answer.innerText()).toMatch(/early\.\n\nWe should discuss/);
  });
}
if (routes.includes("units/L07-U01/index.html")) {
  test("upper course keeps the two parts of the article separate on a phone", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 740 });
    await page.goto("/units/L07-U01/#L07-U01-processing");
    const article = page.locator("#L07-U01-processing");
    const first = article.locator("p").filter({ hasText: "A local paper credited" });
    const second = article.locator("p").filter({ hasText: "Two volunteers had timed" });
    await expect(first).toBeVisible();
    await expect(first).not.toContainText("Two volunteers");
    await expect(second).toBeVisible();
    const boxes = await Promise.all([first.boundingBox(), second.boundingBox()]);
    expect(boxes[1]!.y).toBeGreaterThan(boxes[0]!.y + boxes[0]!.height);
  });
}
if (routes.includes("units/L08-U12/index.html")) {
  test("upper course reading practice has separate hidden answers and distinct written prompts", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 740 });
    for (const unit of ["L05-U01", "L06-U11", "L07-U01", "L08-U12", "L09-U12"]) {
      if (!routes.includes("units/" + unit + "/index.html")) continue;
      await page.goto("/units/" + unit + "/#" + unit + "-read-retrieval");
      const first = page.locator("#" + unit + "-read-retrieval");
      const second = page.locator("#" + unit + "-read-revisit");
      await expect(first.locator("details strong")).toBeHidden();
      await first.locator("summary").click();
      await expect(first.locator("details strong")).toBeVisible();
      await expect(second.locator("details strong")).toBeHidden();
      expect(await first.locator("p").first().innerText()).not.toBe(
        await second.locator("p").first().innerText(),
      );
      await second.locator("summary").click();
      await expect(second.locator("details strong")).toBeVisible();
    }
  });
}
test("course group feedback links only assessed weak skills and clears on retry", async ({
  page,
}) => {
  const data = await result(page, "written");
  data.items[0].earned = 3;
  await submit(page, data);
  const link = page.locator("#skill-links a:visible");
  await expect(link).toHaveCount(1);
  await expect(link).toHaveText("読解の練習に戻る");
  const href = await link.getAttribute("href");
  await page.locator("#retry").click();
  await expect(page.locator("#skill-links")).toBeHidden();
  const retry = await result(page, "written");
  retry.items[0].earned = 3;
  await submit(page, retry);
  await link.click();
  await expect(page).toHaveURL(href!);
  await expect(page.locator("[data-block]:target")).toBeInViewport();
});
if (editionLevels > 0)
  test("course group examiner feedback opens practice inside the right level", async ({ page }) => {
    const level = "L0" + (editionLevels - 1);
    const sheet = JSON.parse(
      readFileSync("generated/finals-" + outputKey + "/final-" + level + "/marks.json", "utf8"),
    );
    await page.goto("/progress/");
    await page.locator("#record-final summary").click();
    await page.fill(
      "#exam-sheet",
      JSON.stringify({
        ...sheet,
        reading: [5, 5, 5, 5, 5],
        listening: [5, 5, 0, 0, 0],
        writing: [5, 5, 5, 5, 5],
        speaking: [5, 5, 5, 5, 5],
      }),
    );
    await page.click("#check-sheet");
    await page.click("#save-sheet");
    await page
      .locator("#result-" + level)
      .getByRole("link", { name: /聴解の練習/ })
      .click();
    await expect(page.locator("#practice-" + level)).toBeInViewport();
    await page
      .locator('[data-chapter="' + level + '-U01"]')
      .getByText("聞く", { exact: true })
      .click();
    await expect(page.locator(":target audio")).toBeVisible();
  });
