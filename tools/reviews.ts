import type { Lesson, Plan, Source } from "../schemas/model.ts";
import type { Review } from "../schemas/review.ts";
import { createHash } from "node:crypto";
export function reviewTargets(l: Lesson, p: Plan, sources: Source[]) {
  const dependencies = sources
    .filter((s) => l.sourceRefs.includes(s.id))
    .sort((a, b) => a.id.localeCompare(b.id, "en"));
  const context = JSON.stringify({
    p,
    dependencies,
    lesson: { ...l, columns: l.columns.map((c) => ({ ...c, reviewStatus: undefined })) },
  });
  return [l, ...l.columns].map((row) => ({
    entityId: row.id,
    kind: "claims" in row ? "column" : "lesson",
    sourceRefs: row.sourceRefs,
    contentHash: createHash("sha256")
      .update(row.id + "\n" + context)
      .digest("hex"),
  }));
}
export function accepted(records: Review[], target: ReturnType<typeof reviewTargets>[number]) {
  const rows = records.filter(
    (r) =>
      r.kind === target.kind &&
      r.entityId === target.entityId &&
      r.contentHash === target.contentHash,
  );
  if (rows.length !== 1) return false;
  const r = rows[0];
  if (
    r.status !== "accepted" ||
    r.findings.some((f) => f.blocking) ||
    target.sourceRefs.some((s) => !r.evidence.some((e) => e.sourceRef === s)) ||
    r.evidence.some((e) => !target.sourceRefs.includes(e.sourceRef))
  )
    return false;
  return (
    r.kind === "lesson" ||
    (r.scores.question > 0 &&
      r.scores.connection > 0 &&
      Object.values(r.scores).reduce((a, b) => a + b, 0) >= 85)
  );
}
