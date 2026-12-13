import type { Catalog } from "./progress.ts";

export const boundaries = [
  {
    key: "school",
    levels: ["L00", "L01", "L02", "L03", "L04"],
    name: "義務教育課程",
    id: "school-end",
    title: "学校課程の総復習",
    last: "L04-U12",
  },
  {
    key: "b1",
    levels: ["L05", "L06"],
    name: "B1課程",
    id: "b1-end",
    title: "B1課程の総復習",
    last: "L06-U12",
  },
  {
    key: "b2",
    levels: ["L07", "L08"],
    name: "B2課程",
    id: "b2-end",
    title: "B2課程の総復習",
    last: "L08-U12",
  },
  {
    key: "c1",
    levels: ["L09"],
    name: "C1志向課程",
    id: "c1-end",
    title: "C1志向課程の総復習",
    last: "L09-U12",
  },
];
export type Group = (typeof boundaries)[number];
export function availableGroups(catalog: Catalog) {
  const units = new Set(catalog.rules.map((r) => r.unit));
  return boundaries.filter((g) =>
    g.levels.every(
      (level) =>
        Array.from({ length: 12 }, (_, i) => level + "-U" + String(i + 1).padStart(2, "0")).every(
          (unit) => units.has(unit),
        ) &&
        catalog.levels?.some((l) => l.id === level && catalog.finals?.some((f) => f.id === l.exam)),
    ),
  );
}
export function cardScope(catalog: Catalog, scope: string | null) {
  const group = boundaries.find((g) => g.key === scope);
  const selected =
    group?.levels ?? (scope && catalog.levels?.some((l) => l.id === scope) ? [scope] : null);
  return new Set(
    catalog.rules
      .filter((r) => !selected || selected.includes(r.unit.slice(0, 3)))
      .flatMap((r) => r.cards),
  );
}
