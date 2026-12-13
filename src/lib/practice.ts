import type { Lesson, Plan } from "../../schemas/model.ts";
export const skillLabels = {
  reading: "読解",
  listening: "聴解",
  writing: "作文",
  speaking: "発話",
};
const labels = { reading: "読む", listening: "聞く", writing: "書く", speaking: "話す" };
export function practiceLinks(p: Plan, l: Lesson) {
  if (p.id !== l.id) throw Error("練習先の章が一致しません");
  return p.exam.sections.map(({ skill, objectiveRef }) => {
    const stage = skill === "reading" ? "processing" : skill;
    const a = l.activities.find(
      (a) =>
        a.stage === stage &&
        a.objectiveRefs.includes(objectiveRef) &&
        (skill !== "listening" || a.sentenceRef),
    );
    if (!a) throw Error(p.id + " " + objectiveRef + " に対応する練習がありません");
    return { skill, label: labels[skill], objectiveRef, href: "/units/" + p.id + "/#" + a.id };
  });
}
