"use strict";
const field = (id) => document.getElementById(id);
const cases = JSON.parse(field("cases").textContent);
const byId = new Map(cases.map((row) => [row.id, row]));
const audio = field("audio");
let records = new Map(),
  active = [],
  pos = 0,
  dirty = false;
const current = () => active[pos];
const status = (row) => records.get(row.id)?.verdict ?? "未点検";
function update() {
  const row = current();
  if (!row) return;
  let heard = !row.audio;
  if (
    row.audio &&
    audio.ended &&
    audio.played.length === 1 &&
    audio.played.start(0) < 0.05 &&
    audio.played.end(0) >= audio.duration - 0.05
  )
    heard = true;
  field("hint").textContent = heard
    ? "実物を点検したら所見を記入してください。"
    : "最初から最後まで聴き、原稿との一致、母音・子音、強勢や間を確認します。";
  field("save").disabled =
    !heard ||
    !field("confirm").checked ||
    !field("note").value.trim() ||
    !field("editor").value.trim();
}
function render() {
  const revision = [...records.values()].filter((r) => r.verdict === "要修正").length;
  field("count").textContent =
    "全" +
    cases.length +
    "件 · 未点検 " +
    (cases.length - records.size) +
    " · 要修正 " +
    revision +
    " · 確認済み " +
    (records.size - revision);
  active = cases.filter(
    (row) =>
      ["group", "unit"].every((k) => !field(k).value || row[k] === field(k).value) &&
      (!field("filter").value || status(row) === field("filter").value),
  );
  pos = Math.max(0, Math.min(pos, active.length - 1));
  field("number").textContent = (active.length ? pos + 1 : 0) + " / " + active.length;
  field("prev").disabled = pos === 0;
  field("next").disabled = pos + 1 >= active.length;
  const row = current();
  audio.pause();
  audio.removeAttribute("src");
  audio.load();
  field("item").hidden = !row;
  if (!row) return;
  const old = records.get(row.id);
  field("itemId").textContent = row.unit + " · " + row.group + " · " + row.id + " · " + status(row);
  field("cue").textContent = row.cue;
  field("notes").textContent = row.notes;
  field("source").href = "../../data/" + row.path + ".json";
  audio.hidden = !row.audio;
  if (row.audio) audio.src = "../../assets/" + row.audio + ".wav";
  field("confirm").checked = false;
  field("verdict").value = old?.verdict ?? "要修正";
  field("note").value = old?.note ?? "";
  field("remove").disabled = !old;
  if (old) field("editor").value = old.editor;
  update();
}
for (const key of ["unit", "group", "filter"]) {
  if (key !== "filter")
    for (const val of new Set(cases.map((row) => row[key]))) field(key).add(new Option(val, val));
  field(key).onchange = () => {
    pos = 0;
    render();
  };
}
for (const key of ["note", "editor", "confirm"]) field(key).oninput = update;
audio.onended = update;
audio.onplay = update;
field("prev").onclick = () => {
  pos--;
  render();
};
field("next").onclick = () => {
  pos++;
  render();
};
field("save").onclick = () => {
  update();
  if (field("save").disabled) return;
  const { id, fingerprint } = current();
  const verdict = field("verdict").value;
  records.set(id, {
    id,
    fingerprint,
    verdict,
    note: field("note").value.trim(),
    editor: field("editor").value.trim(),
    at: new Date().toISOString(),
  });
  dirty = true;
  if (!field("filter").value || field("filter").value === verdict) pos++;
  field("notice").textContent = "記録しました。終了前に書き出してください。";
  render();
};
field("remove").onclick = () => {
  records.delete(current().id);
  dirty = true;
  field("notice").textContent = "記録を取り消しました。";
  render();
};
field("export").onclick = () => {
  const blob = new Blob(
    [JSON.stringify({ schemaVersion: 1, records: [...records.values()] }, null, 2)],
    { type: "application/json" },
  );
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download =
    "audit-" +
    location.pathname
      .split("/")
      .at(-2)
      .replace(/^audit-/, "") +
    ".json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  dirty = false;
  field("notice").textContent = "書き出したファイルを確認してください。";
};
const bounded = (s, n) => typeof s === "string" && s.trim() && s.length <= n;
field("file").onchange = async (event) => {
  const file = event.target.files[0];
  if (!file) return;
  event.target.value = "";
  try {
    if (file.size > 50000000) throw Error();
    const obj = JSON.parse(await file.text());
    if (obj.schemaVersion !== 1 || !Array.isArray(obj.records) || Object.keys(obj).length !== 2)
      throw Error();
    const next = new Map();
    for (const r of obj.records) {
      if (
        Object.keys(r).sort().join(" ") !== "at editor fingerprint id note verdict" ||
        !byId.has(r.id) ||
        next.has(r.id) ||
        byId.get(r.id).fingerprint !== r.fingerprint ||
        !bounded(r.note, 2000) ||
        !bounded(r.editor, 60) ||
        !["要修正", "確認済み"].includes(r.verdict) ||
        new Date(r.at).toISOString() !== r.at ||
        Date.parse(r.at) > Date.now()
      )
        throw Error();
      next.set(r.id, r);
    }
    if (records.size && !window.confirm("現在の点検票を読み込んだ内容に置き換えますか？")) return;
    records = next;
    pos = 0;
    dirty = false;
    field("notice").textContent = "点検票を読み込みました。";
    render();
  } catch {
    field("notice").textContent =
      "点検票を変更できません。形式・重複・教材の版を確認してください。";
  }
};
window.addEventListener("beforeunload", (e) => {
  if (dirty) {
    e.preventDefault();
    e.returnValue = true;
  }
});
render();
