import { visit } from "jsonc-parser";
export function readJson(input: string, limit = 2_000_000): unknown {
  if (new TextEncoder().encode(input).length > limit) throw Error("サイズ上限超過");
  const objects: Set<string>[] = [];
  let depth = 0;
  const enter = () => {
    if (++depth > 60) throw Error("入れ子上限超過");
  };
  visit(
    input,
    {
      onObjectBegin() {
        enter();
        objects.push(new Set());
      },
      onObjectEnd() {
        objects.pop();
        depth--;
      },
      onArrayBegin: enter,
      onArrayEnd() {
        depth--;
      },
      onObjectProperty(key) {
        const keys = objects.at(-1)!;
        if (keys.has(key) || ["__proto__", "constructor", "prototype"].includes(key))
          throw Error("重複または禁止キー " + key);
        keys.add(key);
      },
      onLiteralValue(value) {
        if (typeof value === "number" && !Number.isFinite(value)) throw Error("不正な数値");
      },
      onError(code, offset) {
        throw Error("JSON " + code + " @" + offset);
      },
    },
    { disallowComments: true, allowTrailingComma: false },
  );
  return JSON.parse(input);
}
