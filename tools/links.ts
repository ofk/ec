// These are the static tags emitted by the shared Astro templates.
// Dynamic controls are covered separately by the browser tests.
export function checkLinks(pages: Map<string, string>, recordings: Set<string>, base = "") {
  const root = base.replace(/\/$/u, "") + "/";
  const ids = new Map<string, Set<string>>();
  for (const [file, body] of pages) {
    const anchors = new Set<string>();
    for (const [, id] of body.matchAll(/\sid="([^"]+)"/gu)) {
      if (anchors.has(id)) throw Error("duplicate anchor " + file + "#" + id);
      anchors.add(id);
    }
    ids.set(file, anchors);
  }
  const missing = new Set(recordings);
  let links = 0;
  for (const [file, body] of pages) {
    for (const [tag] of body.matchAll(/<(?:audio|a)\s[^>]*>/gu)) {
      const sound = tag.startsWith("<audio");
      if (sound) {
        const path = tag.match(/\ssrc="([^"]+)"/u)?.[1];
        if (
          !path?.startsWith(root) ||
          !recordings.has(path.slice(root.length)) ||
          !/\scontrols(?:\s|=|>)/u.test(tag)
        )
          throw Error("invalid player " + file + " " + path);
        missing.delete(path.slice(root.length));
        continue;
      }
      const href = tag.match(/\shref="([^"]+)"/u)?.[1];
      if (!href || href.startsWith("https://")) continue;
      const url = new URL(href, "https://course.invalid" + root + file);
      const path = url.pathname.slice(root.length).replace(/\/$/u, "/index.html") || "index.html";
      const anchors = ids.get(path);
      if (
        !anchors ||
        !url.pathname.startsWith(root) ||
        url.origin !== "https://course.invalid" ||
        (url.hash && !anchors.has(decodeURIComponent(url.hash.slice(1))))
      )
        throw Error("broken link " + file + " " + href);
      links++;
    }
  }
  if (missing.size) throw Error("unreachable audio " + [...missing].join(", "));
  return { links, playable: recordings.size };
}
