import { test, expect } from "vitest";
import { checkLinks } from "../../tools/links.ts";
test("a real audio file must have a player and pages must have real destinations", () => {
  const paths = new Set(["audio/one.wav"]);
  const check = (body: string) =>
    checkLinks(
      new Map([
        ["index.html", body],
        ["units/A/index.html", '<h2 id="review">'],
      ]),
      paths,
    );
  const audio = '<audio controls src="/audio/one.wav"></audio>';
  expect(check(audio + '<a href="/units/A/?mode=written#review">')).toEqual({
    links: 1,
    playable: 1,
  });
  expect(() => check("")).toThrow(/unreachable audio/);
  expect(() => check(audio.replace("controls", ""))).toThrow(/player/);
  expect(() => check(audio.replace("one", "two"))).toThrow(/player/);
  expect(() => check(audio + '<a href="/units/B/">')).toThrow(/broken link/);
  expect(() => check(audio + '<a href="/units/A/#missing">')).toThrow(/broken link/);
  expect(() => check(audio + '<h1 id="test"><span id="test">')).toThrow(/duplicate anchor/);
});
