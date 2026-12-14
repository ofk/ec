import { sitePath } from "./site-path.ts";
import { availableGroups, cardScope } from "./groups.ts";
import {
  addAttempt,
  addSitting,
  checkStudy,
  familiarity,
  sittingId,
  attainment,
  parseSitting,
  chapterPass,
  setSkipped,
  type Rule,
  empty,
  key,
  localDay,
  mastered,
  modes,
  parseResult,
  restore,
  retention,
  review,
  summarize,
  type Progress,
  type Catalog,
  type Session,
  type Attempt,
} from "./progress.ts";
import { skillLabels } from "./practice.ts";
import { grade, type Sitting } from "./level-score.ts";
const catalogs = import.meta.glob<Catalog>("../../generated/progress-catalog.json", {
  eager: true,
  import: "default",
});
const catalog = catalogs["../../generated/progress-catalog.json"];
if (!catalog) throw Error("Missing progress catalog");
const find = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const all = (selector: string) => Array.from(document.querySelectorAll<HTMLElement>(selector));
const area = (id: string) => find<HTMLTextAreaElement>(id);
const warning = find("warning");
let state = empty(catalog);
let writable = false;
function alertUser(text: string) {
  warning.hidden = false;
  warning.textContent = text;
}
function load() {
  try {
    const raw = localStorage.getItem(key);
    state = raw === null ? empty(catalog) : restore(raw, catalog);
    writable = true;
    warning.hidden = true;
  } catch {
    writable = false;
    state = empty(catalog);
    alertUser(
      "記録が破損・非互換、または保存を利用できません。学習記録から控えを保存し、復元を確認してください。",
    );
  }
}
function write(update: (draft: Progress) => void) {
  load();
  if (!writable) return false;
  try {
    const draft = structuredClone(state);
    update(draft);
    const raw = JSON.stringify(draft);
    state = restore(raw, catalog);
    localStorage.setItem(key, raw);
    return true;
  } catch {
    load();
    alertUser("保存できません。入力や重複、空き容量を確認し、記録を書き出してください。");
    return false;
  }
}
const current = document.querySelector<HTMLElement>("[data-unit]")?.dataset.unit;
const today = () => localDay(new Date());
function gates() {
  for (const section of all("[data-required]")) {
    section.querySelector("details")?.remove();
    const ok =
      writable &&
      section.dataset.required!.split(" ").every((id) => {
        const rule = catalog.rules.find((r) => r.unit === id);
        return rule && mastered(state, rule);
      });
    section.querySelector<HTMLElement>("[data-lock]")!.hidden = ok;
    if (ok) section.append(section.querySelector("template")!.content.cloneNode(true));
  }
}
function statusLabel(rule: Rule) {
  const pass = chapterPass(state, rule);
  if (pass === "written") return "章合格（音声なし）";
  if (pass === "skip") return "章合格（スキップ）";
  return pass ? "章合格" : "未合格";
}
const skipPanel = document.querySelector<HTMLElement>("[data-skip-unit]");
const skipRule = catalog.rules.find((r) => r.unit === skipPanel?.dataset.skipUnit);
if (skipRule) {
  const next = catalog.rules[catalog.rules.indexOf(skipRule) + 1];
  const group = availableGroups(catalog).find((g) => g.last === skipRule.unit);
  if (group) {
    find<HTMLAnchorElement>("after-skip").href = sitePath("/groups/" + group.key + "/");
    find("after-skip").textContent = group.name + "のまとめへ";
  } else if (next) {
    find<HTMLAnchorElement>("after-skip").href = sitePath("/units/" + next.unit + "/");
    find("after-skip").textContent = "次章へ";
  }
  find("skip").onclick = () => {
    const undo = state.skips.some((s) => s.unit === skipRule.unit);
    if (
      !undo &&
      !confirm(
        skipRule.unit +
          " の章試験をスキップして合格扱いにしますか？ 発展コラムが解放され、得点は付きません。",
      )
    )
      return;
    if (write((d) => setSkipped(d, skipRule, !undo))) draw();
  };
}
function gradeLabel(s: ReturnType<typeof grade>) {
  return (
    (s.pass ? "試験合格" : "試験未合格") +
    " · " +
    s.total +
    "/100点　" +
    s.parts.map((p, i) => ["読", "聴", "書", "話"][i] + " " + p.score).join(" ／ ")
  );
}
function drawLevels() {
  const { levels, groups, done, baseline, incomplete, covered } = attainment(state, catalog);
  for (const group of groups) {
    for (const node of all('[data-group-status="' + group.key + '"]')) {
      node.textContent =
        (group.complete ? "修了（内部評価）" : "未修了") +
        " · " +
        (group.chapters - group.missing.length) +
        "/" +
        group.chapters +
        "章合格 · 別紙 " +
        (group.levels.length - group.exams.length) +
        "/" +
        group.levels.length;
    }
    const modes = document.querySelector<HTMLElement>('[data-group-modes="' + group.key + '"]');
    if (modes)
      modes.textContent =
        "章合格のうち、音声なし " + group.written + "章、スキップ " + group.skipped + "章";
    const link = document.querySelector<HTMLAnchorElement>('[data-group-next="' + group.key + '"]');
    if (!link) continue;
    const unit = group.missing[0],
      exam = group.exams[0];
    const test = exam && (!unit || exam.id < unit.unit.slice(0, 3));
    link.href = test
      ? sitePath("/progress/#result-" + exam.id)
      : unit
        ? sitePath("/units/" + unit.unit + "/")
        : group.complete
          ? "#practice"
          : sitePath("/progress/#finals");
    link.textContent = test
      ? exam.id + " の段階試験を確認する"
      : unit
        ? unit.unit + " を学ぶ"
        : group.complete
          ? "もう一度練習する"
          : "学校の必修項目を確認する";
  }
  const finished = levels.filter((l) => l.complete).at(-1);
  const next = levels.find((l) => !l.complete);
  if (find("resume")) {
    const last = state.visits.toSorted((a, b) => b.last.localeCompare(a.last))[0];
    const active = levels.find((l) => l.id === last?.unit.slice(0, 3)) ?? next ?? levels.at(-1);
    if (active) {
      const group = groups.find((g) => g.levels.includes(active.id));
      if (group) {
        const link = find<HTMLAnchorElement>("home-group");
        link.hidden = false;
        link.textContent = group.name + "のまとめ" + (group.complete ? "（修了）" : "");
        link.href = sitePath("/groups/" + group.key + "/");
      }
      const target = group ? levels.find((l) => group.levels.includes(l.id) && !l.complete) : next;
      find("studying").textContent = (active.complete ? "復習中　" : "学習中　") + active.id;
      find("cefr").textContent = active.cefr;
      find("hints").textContent = active.hints;
      const head = finished
        ? "修了済み " + finished.id + " · " + finished.cefr + "（内部評価）。"
        : "内部修了済みの段階はありません。";
      find("milestone").textContent =
        head +
        (done ? "義務教育の英語範囲を修了（本教材内）。" : "") +
        (target
          ? target.id +
            "　" +
            target.goal +
            "。" +
            (target.passed === 12 && !target.examPass ? "別紙の段階試験に進めます。" : "")
          : group?.key === "school" && !done
            ? "学校範囲の評価状況を学習記録で確認してください。"
            : "課程のまとめで復習できます。");
      const resume = find<HTMLAnchorElement>("resume");
      const r =
        catalog.rules.find((r) => r.unit === last?.unit) ??
        catalog.rules.find((r) => !mastered(state, r)) ??
        catalog.rules.at(-1)!;
      find("current").textContent = r.title ?? r.unit;
      resume.href = sitePath("/units/" + r.unit + "/");
      resume.textContent = last ? "続きから読む" : mastered(state, r) ? "復習する" : "学習を始める";
      find("resume-label").textContent = last
        ? "最後に開いた章　" + last.unit
        : "学習する章　" + r.unit;
    }
  }
  const label = (l: (typeof levels)[number]) =>
    l.complete
      ? "修了（内部評価）"
      : l.passed +
        "/12章合格 · " +
        (l.examPass ? "段階試験合格" : l.attempts.length ? "段階試験の復習へ" : "段階試験未受験");
  for (const a of all("[data-level-status]")) {
    const level = levels.find((l) => l.id === a.dataset.levelStatus);
    if (level) a.textContent = label(level) + " → 成績";
  }
  if (!find("level-results")) return;
  const add = (parent: HTMLElement, tag: string, text: string) => {
    const node = document.createElement(tag);
    node.textContent = text;
    parent.append(node);
    return node;
  };
  find("school-result").textContent =
    (done ? "義務教育の英語範囲を修了（本教材内）" : "義務教育の英語範囲は未修了") +
    "。" +
    (baseline
      ? "対応する章の技能評価 " + covered + "/142項目。"
      : "教材の対応に未確認の項目があります。") +
    "5段階の修了と全項目の評価が必要です。";
  const missing = find("missing-evidence");
  missing.replaceChildren();
  find("unassessed").hidden = !incomplete.length;
  for (const unit of new Set(incomplete.map((m) => m.unit))) {
    const r = catalog.rules.find((r) => r.unit === unit);
    if (!r) continue;
    const skills = new Set(
      incomplete
        .filter((m) => m.unit === unit)
        .map((m) => ["読解", "聴解", "作文", "発話"][r.objectives.indexOf(m.objective)]),
    );
    const link = document.createElement("a");
    link.href = sitePath("/exam/" + unit + "/");
    link.textContent = unit + "　" + [...skills].join("・");
    missing.append(link, document.createElement("br"));
  }
  for (const level of levels) {
    if (!catalog.finals?.some((k) => k.id === level.exam)) continue;
    const section = find("result-" + level.id);
    section.replaceChildren();
    add(section, "h3", level.id + "　" + level.cefr);
    add(section, "p", label(level));
    if (level.complete) add(section, "p", level.hints + "（参考）");
    const group = groups.find((g) => g.levels.includes(level.id));
    level.attempts.forEach((a, i) => {
      const p = add(
        section,
        "p",
        a.day +
          "　" +
          (i ? "再受験 " + i : "初回") +
          "　" +
          gradeLabel(a) +
          (a.minutes ? " · " + a.minutes + "分" : "") +
          (a.wordsPerMinute !== null
            ? " · 初見読解 " +
              a.readingSeconds +
              "秒、約" +
              a.wordsPerMinute +
              "語/分（読解 " +
              a.parts[0].score +
              "/25）"
            : ""),
      );
      if (!a.pass && group) {
        const low = Math.min(...a.parts.map((part) => part.score));
        const names = a.parts
          .filter((part) => part.score === low)
          .map((part) => skillLabels[part.skill]);
        const link = document.createElement("a");
        link.textContent = level.id + " で" + names.join("・") + "の練習を選ぶ";
        link.href = sitePath("/groups/" + group.key + "/#practice-" + level.id);
        p.append("　", link, "　");
      }
      const cancel = add(p, "button", "記録を取り消す");
      cancel.onclick = () => {
        if (
          confirm(level.id + " " + a.day + " の受験記録を取り消しますか？") &&
          write((d) => {
            d.finals = d.finals.filter((x) => sittingId(x) !== sittingId(a));
          })
        )
          draw();
      };
    });
    if (group) {
      const back = document.createElement("a");
      back.textContent = group.name + "のまとめで修了状況を確認";
      back.href = sitePath("/groups/" + group.key + "/");
      section.append(back);
    }
    const details = add(section, "details", "");
    add(details, "summary", "試験の進め方");
    add(
      details,
      "p",
      "試験官と一緒に " +
        level.exam +
        " の別紙を使います。受験者は paper.txt に回答し、試験官が listen.wav を2回再生して発話の相手を務めます。採点には examiner.txt と marks.json を使います。",
    );
    const button = add(details, "button", "採点票を取り込む");
    button.onclick = () => {
      find<HTMLDetailsElement>("record-final").open = true;
      find("exam-day").focus();
    };
  }
  const log = find("study-log");
  log.replaceChildren();
  find("study-total").textContent = state.study.length
    ? "記入分の合計 " +
      state.study.reduce((n, s) => n + s.minutes, 0) +
      "分 · " +
      new Set(state.study.map((s) => s.unit)).size +
      "章"
    : "未記録";
  for (const s of state.study.toSorted((a, b) => b.day.localeCompare(a.day))) {
    const row = add(
      log,
      "p",
      s.day +
        "　" +
        s.unit +
        "　" +
        s.minutes +
        "分" +
        (s.prior ? " · 学習前は「" + s.prior + "」" : ""),
    );
    add(row, "button", "取り消す").onclick = () => {
      if (
        confirm(s.day + " " + s.unit + " の学習時間を取り消しますか？") &&
        write((d) => {
          d.study = d.study.filter((x) => x.unit !== s.unit || x.day !== s.day);
        })
      ) {
        find("study-notice").textContent = "記録を取り消しました。";
        draw();
      }
    };
  }
  const lines = [7, 30].map((days) => {
    const observations = catalog.rules
      .flatMap((r) => retention(state, r))
      .filter((o) => o.days === days);
    const count = (s: string) => observations.filter((o) => o.status === s).length;
    const measured = count("基準到達") + count("要再練習");
    return (
      days +
      "日後　" +
      (measured ? "基準到達 " + count("基準到達") + "/" + measured + "章" : "測定なし") +
      " · 受験時期 " +
      count("受験時期") +
      "章 · 期限内に未測定 " +
      count("未測定") +
      "章"
    );
  });
  find("retention-results").textContent =
    "四技能の初回合格から計測し、各期間の最初の評価済み試験を集計します。" + lines.join("。");
}
if (find("study-form")) {
  const form = find<HTMLFormElement>("study-form"),
    unit = find<HTMLSelectElement>("study-unit"),
    day = find<HTMLInputElement>("study-day"),
    minutes = find<HTMLInputElement>("study-minutes"),
    prior = find<HTMLSelectElement>("study-prior"),
    notice = find("study-notice");
  for (const r of catalog.rules) unit.add(new Option(r.unit + " " + (r.title ?? ""), r.unit));
  for (const choice of familiarity) prior.add(new Option(choice, choice));
  day.value = today();
  day.max = today();
  form.onsubmit = (ev) => {
    ev.preventDefault();
    const row = {
      unit: unit.value,
      day: day.value,
      minutes: Number(minutes.value),
      prior: prior.value || null,
    };
    try {
      checkStudy([...state.study, row], catalog);
    } catch (e) {
      notice.textContent = e instanceof Error ? e.message : "日付・分数を確認してください。";
      return;
    }
    if (write((d) => d.study.push(row))) {
      minutes.value = "";
      prior.value = "";
      notice.textContent = row.unit + " の学習時間を保存しました。";
      draw();
    }
  };
}
if (find("exam-sheet")) {
  const day = find<HTMLInputElement>("exam-day"),
    minutes = find<HTMLInputElement>("exam-duration"),
    seconds = find<HTMLInputElement>("reading-time"),
    sheet = area("exam-sheet"),
    score = find("sheet-score"),
    save = find("save-sheet");
  day.max = today();
  day.value = today();
  let pending: Sitting | undefined;
  function invalidate() {
    pending = undefined;
    score.textContent = "";
    save.hidden = true;
  }
  for (const field of [day, minutes, seconds, sheet]) field.oninput = invalidate;
  find("check-sheet").onclick = () => {
    invalidate();
    try {
      const s = parseSitting(sheet.value, day.value, minutes.value, catalog, seconds.value);
      addSitting({ ...state, finals: [...state.finals] }, s);
      score.textContent =
        s.sheet.id + "　" + s.day + "　" + gradeLabel(grade(s.sheet, catalog.finals ?? []));
      pending = s;
      save.hidden = false;
    } catch (err) {
      score.textContent = err instanceof Error ? err.message : "採点票を確認してください。";
    }
  };
  save.onclick = () => {
    if (!pending) return;
    const s = pending;
    let added = false;
    if (
      write((d) => {
        added = addSitting(d, s);
      })
    ) {
      invalidate();
      sheet.value = "";
      minutes.value = "";
      seconds.value = "";
      draw();
      score.textContent = added
        ? "保存しました。" + s.sheet.id + "　" + gradeLabel(grade(s.sheet, catalog.finals ?? []))
        : "この採点票は同じ日に登録済みです。";
    }
  };
}

function draw() {
  if (find("history") || find("resume") || all("[data-level-status]").length) drawLevels();
  if (skipPanel && skipRule) {
    const skipped = state.skips.some((s) => s.unit === skipRule.unit);
    skipPanel.hidden = !writable || (!skipped && mastered(state, skipRule));
    find("skip").textContent = skipped ? "スキップを取り消す" : "章試験をスキップして合格にする";
    find("skipped").hidden = !skipped;
  }
  gates();
  for (const label of all("[data-status]")) {
    const r = catalog.rules.find((r) => r.unit === label.dataset.status)!;
    label.textContent = statusLabel(r);
  }
  if (current)
    find("read").textContent = state.visits.find((v) => v.unit === current)?.read
      ? "既読を取り消す"
      : "既読にする";
  if (find("resume")) {
    const v = state.visits.toSorted((a, b) => b.last.localeCompare(a.last))[0];
    if (v) {
      find<HTMLAnchorElement>("resume").href = sitePath("/units/" + v.unit + "/#" + v.block);
      find("resume").textContent = "続きから読む";
      find("resume-label").textContent = "最後に開いた章　" + v.unit;
    }
    find("due").textContent = "復習 " + state.cards.filter((c) => c.due <= today()).length + " 枚";
    find("count").textContent = catalog.rules.filter((r) => mastered(state, r)).length + " 章合格";
  }
  if (find("history")) {
    find("history").replaceChildren();
    for (const r of catalog.rules) {
      const link = document.createElement("a");
      link.href = sitePath("/units/" + r.unit + "/");
      link.textContent = r.unit;
      const v = state.visits.find((row) => row.unit === r.unit);
      const attempts = state.attempts.filter((a) => a.assessmentId === r.exam);
      const delayed = retention(state, r);
      const p = document.createElement("p");
      p.append(
        link,
        "　" +
          (v?.read ? "既読" : v ? "閲覧中" : "未読") +
          " · " +
          statusLabel(r) +
          " · 定着" +
          (delayed.length ? "確認" : "未確認"),
      );
      find("history").append(p);
      const skip = state.skips.find((s) => s.unit === r.unit);
      if (skip) {
        const entry = document.createElement("p");
        entry.textContent =
          new Date(skip.at).toLocaleDateString("ja-JP") + "　章試験をスキップ（採点なし）";
        find("history").append(entry);
      }
      for (const item of delayed) {
        const line = document.createElement("p");
        line.textContent =
          item.days +
          "日後　" +
          item.status +
          " · " +
          new Date(item.from).toLocaleString("ja-JP") +
          " から ";
        if (item.status === "受験時期") {
          const test = document.createElement("a");
          test.href = sitePath("/exam/" + r.unit + "/?mode=retention");
          test.textContent = "定着を確認する";
          line.append(test);
        }
        find("history").append(line);
      }
      for (const a of attempts) {
        const entry = document.createElement("p");
        entry.textContent =
          a.at.slice(0, 10) +
          " " +
          {
            qualification: "進級（4技能）",
            written: "進級（音声なし）",
            practice: "練習",
            retention: "定着",
          }[a.mode] +
          " · " +
          describe(a);
        find("history").append(entry);
      }
    }
    find("external").replaceChildren();
    for (const e of state.external) {
      const li = document.createElement("li");
      li.textContent = [e.day, e.name, e.skill, e.score].join(" · ");
      find("external").append(li);
    }
  }
}
function describe(a: Attempt) {
  const r = catalog.rules.find((rule) => rule.exam === a.assessmentId)!;
  const s = summarize(a, r);
  return (
    (s.total === null
      ? "未評価あり"
      : s.total + " / " + s.maximum + "　" + (s.passed ? "基準到達" : "再練習")) +
    "　" +
    s.totals.map((n, i) => ["読", "聞", "書", "話"][i] + " " + (n ?? "未評価")).join(" · ") +
    (s.weak.length ? "　復習 " + s.weak.join("、") : "")
  );
}
load();
if (current) {
  const blocks = all("[data-block]");
  function visit(block: string) {
    const old = state.visits.find((v) => v.unit === current);
    const at = new Date().toISOString();
    write((d) => {
      const v = d.visits.find((row) => row.unit === current);
      if (v) {
        v.last = at;
        v.block = block;
      } else d.visits.push({ unit: current!, first: at, last: at, block, read: false });
    });
    if (!old) draw();
  }
  if (writable) {
    visit(state.visits.find((v) => v.unit === current)?.block ?? blocks[0].id);
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries)
          if (
            entry.isIntersecting &&
            entry.target.id !== state.visits.find((v) => v.unit === current)?.block
          )
            visit(entry.target.id);
      },
      { rootMargin: "0px 0px -65% 0px" },
    );
    for (const b of blocks) observer.observe(b);
  }
  find("read").onclick = () => {
    write((d) => {
      const v = d.visits.find((v) => v.unit === current)!;
      v.read = !v.read;
    });
    draw();
  };
}
const exam = document.querySelector<HTMLElement>("[data-exam]")?.dataset.exam;
if (exam) {
  const mode = find<HTMLSelectElement>("mode");
  const initial = new URL(location.href).searchParams.get("mode");
  if (initial === "retention" || initial === "written") mode.value = initial;
  let session: Session;
  let pending: Attempt | undefined;
  function clear() {
    pending = undefined;
    find("save").hidden = true;
    find("score").textContent = "";
    find("skill-links").hidden = true;
  }
  function begin() {
    clear();
    session = {
      attemptId: crypto.randomUUID(),
      mode: modes.find((m) => m === mode.value)!,
      assessmentId: exam!,
    };
    const r = catalog.rules.find((rule) => rule.exam === exam)!;
    const prev = state.attempts.filter((a) => a.assessmentId === exam).at(-1);
    const weak = prev ? summarize(prev, r).weak : [];
    const weakness =
      session.mode === "practice" && weak.length
        ? "重点練習 " + weak.join("、") + "。この技能の新作4問は前回のつまずきに焦点を合わせ。\n"
        : "";
    const written = session.mode === "written";
    find("standard-guide").hidden = written;
    find("written-guide").hidden = !written;
    const template = area("prompt").dataset[written ? "written" : "template"]!;
    area("prompt").value =
      weakness +
      template.replaceAll("{attempt}", session.attemptId).replaceAll("{mode}", session.mode);
    area("result").value = "";
    find("copy-status").textContent = "";
  }
  begin();
  mode.onchange = begin;
  find("retry").onclick = begin;
  find("copy").onclick = async () => {
    try {
      await navigator.clipboard.writeText(area("prompt").value);
      find("copy-status").textContent = "コピーしました。";
    } catch {
      area("prompt").focus();
      area("prompt").select();
      find("copy-status").textContent = "選択中の全文を手動でコピーしてください。";
    }
  };
  area("result").oninput = clear;
  find("calc").onclick = () => {
    clear();
    try {
      pending = parseResult(area("result").value, catalog, session);
      find("score").textContent = describe(pending);
      find("save").hidden = false;
    } catch {
      find("score").textContent =
        "取り込めません。受験ID、モード、版、配点、技能、全" +
        (session.mode === "written" ? 10 : 20) +
        "問の形式を確認してください。";
    }
  };
  find("save").onclick = () => {
    if (pending && write((d) => addAttempt(d, pending!))) {
      draw();
      find("score").textContent = describe(pending) + "　保存しました。";
      const rule = catalog.rules.find((r) => r.exam === exam)!;
      const back = document.createElement("a");
      const passed = mastered(state, rule);
      back.href = sitePath("/units/" + rule.unit + "/" + (passed ? "#review" : ""));
      back.textContent = passed ? "章に戻る・コラムを読む" : "章を復習する";
      find("score").append(" ", back);
      const { weak } = summarize(pending, rule);
      for (const link of all("[data-weak]")) link.hidden = !weak.includes(link.dataset.weak!);
      find("skill-links").hidden = !weak.length;
      find("save").hidden = true;
      pending = undefined;
    }
  };
}
if (find("card-count")) {
  const select = find<HTMLSelectElement>("card-scope");
  const scope = new URLSearchParams(location.search).get("scope") ?? "";
  select.value = Array.from(select.options).some((o) => o.value === scope) ? scope : "";
  const allowed = cardScope(catalog, select.value);
  const records = new Map(state.cards.map((c) => [c.id, c]));
  const cards = all("[data-card]").filter((c) => allowed.has(c.dataset.card!));
  const day = today();
  const due = cards.filter((c) => (records.get(c.dataset.card!)?.due ?? "9999-12-31") <= day);
  const fresh = cards.filter((c) => !records.has(c.dataset.card!)).slice(0, 6);
  const queue = [...due, ...fresh];
  function next() {
    cards.forEach((c) => {
      c.hidden = c !== queue[0];
    });
    const deadline = state.cards
      .filter((c) => allowed.has(c.id))
      .map((c) => c.due)
      .sort()[0];
    find("card-count").textContent = queue.length
      ? "残り " + queue.length + " 枚"
      : "今回はここまで。" + (deadline ? " 次回 " + deadline : "");
  }
  for (const btn of all("[data-ok]"))
    btn.onclick = () => {
      const id = queue[0].dataset.card!;
      if (
        write((d) => {
          const old = d.cards.find((c) => c.id === id);
          d.cards = d.cards.filter((c) => c.id !== id);
          d.cards.push(review(id, old, btn.dataset.ok === "yes", today()));
        })
      ) {
        queue.shift();
        next();
      }
    };
  next();
}
if (find("backup-text")) {
  const areaBackup = area("backup-text");
  const message = find("restore-status");
  let pending: string | undefined;
  function cancel() {
    pending = undefined;
    find("replace").hidden = true;
    message.textContent = "";
  }
  areaBackup.oninput = cancel;
  function show(k: string) {
    cancel();
    try {
      areaBackup.value = localStorage.getItem(k) ?? (k === key ? JSON.stringify(state) : "");
    } catch {
      areaBackup.value = JSON.stringify(state);
    }
  }
  find("export").onclick = () => show(key);
  find("previous").onclick = () => show(key + ":previous");
  find("inspect").onclick = () => {
    cancel();
    try {
      const s = restore(areaBackup.value, catalog);
      pending = JSON.stringify(s);
      message.textContent =
        "試験 " +
        s.attempts.length +
        " 件、段階試験 " +
        s.finals.length +
        " 件、スキップ " +
        s.skips.length +
        " 件、復習 " +
        s.cards.length +
        " 件、学習時間 " +
        s.study.length +
        " 件、外部試験 " +
        s.external.length +
        " 件。現在の履歴を置き換えます。";
      find("replace").hidden = false;
    } catch {
      message.textContent = "無効または旧版です。現在の履歴を保持します。";
    }
  };
  function replace(raw: string) {
    try {
      localStorage.setItem(key + ":previous", localStorage.getItem(key) ?? JSON.stringify(state));
      localStorage.setItem(key, raw);
      cancel();
      load();
      draw();
      message.textContent = "保存しました。";
    } catch {
      alertUser("保存できません。容量とブラウザ設定をご確認ください。");
    }
  }
  find("replace").onclick = () => {
    if (pending) replace(pending);
  };
  find("reset").onclick = () => {
    if (confirm("学習記録をリセットしますか？")) replace(JSON.stringify(empty(catalog)));
  };
  const form = find<HTMLFormElement>("external-form");
  form.onsubmit = (e) => {
    e.preventDefault();
    const data = new FormData(form);
    const field = (name: string) => String(data.get(name)).trim();
    if (
      write((d) =>
        d.external.push({
          id: crypto.randomUUID(),
          day: field("day"),
          name: field("name"),
          skill: field("skill"),
          score: field("score"),
        }),
      )
    ) {
      form.reset();
      draw();
    }
  };
}
draw();
window.addEventListener("pagehide", () => {
  for (const node of all("[data-required] details")) node.remove();
});
window.addEventListener("pageshow", () => {
  load();
  draw();
});
window.addEventListener("storage", () => {
  load();
  draw();
});
