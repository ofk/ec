export const parts = ["reading", "listening", "writing", "speaking"] as const;
export type ExamKey = { id: string; version: number; fingerprint: string };
export type Sheet = ExamKey & Record<(typeof parts)[number], number[]>;
export type Sitting = {
  day: string;
  minutes: number | null;
  readingSeconds?: number;
  sheet: Sheet;
};

export function validSheet(value: unknown, keys: ExamKey[]): Sheet {
  if (
    !value ||
    typeof value !== "object" ||
    Array.isArray(value) ||
    Object.keys(value).sort().join(" ") !==
      "fingerprint id listening reading speaking version writing"
  )
    throw Error("採点票は marks.json の項目だけを含めてください。");
  const data = value as Sheet;
  if (
    !keys.some(
      (k) => k.id === data.id && k.version === data.version && k.fingerprint === data.fingerprint,
    )
  )
    throw Error("段階・版・原稿の指紋が一致しません。");
  for (const part of parts) {
    const row = data[part];
    if (
      !Array.isArray(row) ||
      row.length !== 5 ||
      !row.every(
        (n) =>
          Number.isInteger(n) &&
          n >= 0 &&
          n <= 5 &&
          (part === "writing" || part === "speaking" || n === 0 || n === 5),
      )
    )
      throw Error(
        "四技能各5項目を採点してください。読解と聴解は0か5、作文と発話は0〜5の整数です。",
      );
  }
  const { id, version, fingerprint, reading, listening, writing, speaking } = data;
  return { id, version, fingerprint, reading, listening, writing, speaking };
}

export function grade(sheet: Sheet, keys: ExamKey[]) {
  const result = validSheet(sheet, keys);
  const { id, version, fingerprint } = result;
  const scores = parts.map((skill) => ({ skill, score: result[skill].reduce((a, b) => a + b, 0) }));
  const total = scores.reduce((sum, p) => sum + p.score, 0);
  return {
    id,
    version,
    fingerprint,
    parts: scores,
    total,
    pass: total >= 80 && scores.every((p) => p.score >= 15),
  };
}
