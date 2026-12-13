import { independentReviewer, type Review, type SchoolReview } from "../schemas/review.ts";
import type { coverage } from "./coverage.ts";
import { issue, type Issue } from "./validate.ts";

type Schools = ReturnType<typeof coverage>["school"];
type Target = { kind: string; entityId: string; contentHash: string; accepted: boolean };
export function checkSchoolReviews(
  schools: Schools,
  baselineHash: string,
  records: SchoolReview[],
  targets: Target[],
  reviews: Review[],
  strict: boolean,
) {
  const issues: Issue[] = [];
  const all = [...schools.primary, ...schools.junior];
  const assessments = new Map<string, SchoolReview>();
  const notes = new Set<string>();
  for (const record of records) {
    const { id, contentHash, reviewRef, reviewer } = record;
    const target = targets.find((t) => t.entityId === id && t.kind === "lesson");
    const review = reviews.find(
      (r) =>
        r.id === reviewRef &&
        r.entityId === id &&
        r.kind === "lesson" &&
        r.contentHash === contentHash,
    );
    const expected = all
      .filter((r) => r.unitRef === id)
      .map((r) => r.id)
      .sort();
    const refs = record.items.map((i) => i.itemRef).sort();
    if (
      record.baselineHash !== baselineHash ||
      record.status !== "accepted" ||
      !target?.accepted ||
      contentHash !== target.contentHash ||
      !review ||
      !independentReviewer({ author: review.author, reviewer }) ||
      refs.join() !== expected.join() ||
      records.filter((r) => r.id === id).length !== 1
    ) {
      issues.push(
        issue("QA-01", id, "schoolReview", "学校基準・章の版、項目一覧、担当と判定を確認"),
      );
      continue;
    }
    for (const item of record.items) {
      const note = item.assessment.trim();
      if (notes.has(note)) {
        issues.push(issue("QA-01", item.itemRef, "assessment", "学校項目ごとに異なる根拠を記載"));
        continue;
      }
      notes.add(note);
      assessments.set(item.itemRef, record);
    }
  }
  const report = (rows: Schools["primary"]) =>
    rows.map((row) => {
      const record = assessments.get(row.id);
      if (!record || !row.taught || !row.practiced || !row.assessed) {
        if (strict)
          issues.push(issue("QA-01", row.id, "schoolReview", "学校項目の現行版の個別照合が必要"));
        return row;
      }
      const { method, reviewedAt, reviewer, reviewRef, contentHash } = record;
      return {
        ...row,
        status: "対応を個別照合済み",
        review: {
          method,
          reviewedAt,
          reviewer,
          reviewRef,
          contentHash,
          assessment: record.items.find((i) => i.itemRef === row.id)!.assessment,
        },
      };
    });
  const school = { primary: report(schools.primary), junior: report(schools.junior) };
  return { issues, school };
}
