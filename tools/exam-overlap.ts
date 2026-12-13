import type { FinalExam } from "../schemas/final.ts";
import type { Lesson, Plan } from "../schemas/model.ts";
import type { Spiral } from "../schemas/spiral.ts";
import { issue, type Issue } from "./validate.ts";
const numbers = new Set(
  "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty thirty forty fifty sixty seventy eighty ninety hundred thousand".split(
    " ",
  ),
);
const names = new Set(
  "Sam Sue Jo Kim Alex Mia Ben Tom Max Kai Pat Lee Bill Amy Chris Dan Bob Alice Paul Ann John Jane Mary".split(
    " ",
  ),
);
// Flag reused sentences even if a name or quantity changes. This cannot
// detect all paraphrases or measure equivalent difficulty.
export function examSentences(text: string) {
  const result: string[] = [];
  for (const part of text.split(/[^a-zA-Z0-9,;: ‘'’"“”\u002d]+/u)) {
    const words = part.trim().match(/[A-Za-z0-9]+(?:['’\u002d][a-zA-Z]+)*/g) ?? [];
    if (words.length < 5) continue;
    result.push(
      words
        .map((word, i) => {
          if (/^\d+$/.test(word) || numbers.has(word.toLowerCase())) return "#";
          if ((i > 0 && /^[A-Z][a-z]+$/.test(word)) || names.has(word)) return "@";
          return word.toLowerCase().replaceAll("’", "'");
        })
        .join(" "),
    );
  }
  return result;
}
export function checkOverlap(
  exams: FinalExam[],
  plans: Plan[],
  lessons: Lesson[],
  recaps: Spiral[],
  examinerSamples: string[],
) {
  const issues: Issue[] = [];
  const practice = new Set(
    [
      ...lessons.flatMap((l) => [
        ...l.sentences.map((s) => s.en),
        ...l.activities.flatMap((a) => [a.prompt, a.answer, a.reason]),
      ]),
      ...plans.flatMap((p) => p.exam.sections.map((s) => s.anchor)),
      ...examinerSamples,
      ...recaps.flatMap((r) => r.entries.map((e) => e.en)),
    ].flatMap(examSentences),
  );
  for (const f of exams) {
    for (const [name, body] of Object.entries({
      reading: f.reading.passage,
      listening: f.listening.passage,
      writing: f.writing.model,
      speaking: f.speaking.model,
      followUp: f.speaking.followUp,
    })) {
      for (const phrase of examSentences(body))
        if (practice.has(phrase))
          issues.push(
            issue("ASM-02", f.id, name, "人名・数詞の置換を含む既出の英文。別の場面を作成"),
          );
    }
  }
  return issues;
}
