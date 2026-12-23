import { existsSync, statSync } from "node:fs";
import { join } from "node:path";

import { afterAll, beforeAll, expect, test } from "vitest";

import { buildSite, countOccurrences, removeDir } from "./helpers/build-site.js";

const RELEASE_LINK = 'href="https://github.com/intermynd-instruments/ems-releases/releases/latest"';
let home = "";
let outputDir = "";

beforeAll(async () => {
  const site = await buildSite("build");
  outputDir = site.outputDir;
  home = site.pages.get("index.html") ?? "";
}, 120_000);

afterAll(() => removeDir(outputDir));

test("the homepage keeps the four-product grid and working EMS and Polydeck anchors", () => {
  const products = home.match(/<section\b[^>]*id="products".*?<\/section>/s)?.[0] ?? "";
  const names = Array.from(products.matchAll(/<h3\b[^>]*>(.*?)<\/h3>/gs), (match) => match[1]);
  expect(names).toEqual(["DS-8 Drumstream", "Trackspace", "Polydeck", "EMS"]);
  expect(home).not.toContain("Kaiser-1");
  expect(home).toContain('href="#polydeck"');
  expect(products).toContain('id="polydeck"');
  expect(home).toContain('href="#ems"');
  expect(countOccurrences(home, 'id="ems"')).toBe(1);
});

test("the EMS card links the intro in its description and offers the latest Mac release", () => {
  const card = home.match(/<article\b[^>]*id="ems-card".*?<\/article>/s)?.[0] ?? "";
  const description = card.match(/<p\b[^>]*>.*?<\/p>/s)?.[0] ?? "";
  expect(description).toContain("Electro Music System");
  expect(description).toContain(
    'href="https://www.youtube.com/watch?v=TKniclDi1II&amp;lc=UgxDndSZKqrJUIJl9o14AaABAg"',
  );
  expect(description).toContain("Watch the intro");
  expect(card).toContain("Preview");
  expect(card).toContain(RELEASE_LINK);
  expect(card).toContain("Download for Mac");
  expect(card).toContain('src="/img/ems.png"');
  expect(card).toContain('data-video-embed="https://www.youtube-nocookie.com/embed/TKniclDi1II?');
  expect(card).not.toContain("Watch demo");
  expect(card).not.toContain("<audio");
  expect(existsSync(join(outputDir, "img/ems-undertow.mp3"))).toBe(false);
});

test("the EMS section pairs the new walkthrough with the same public release", () => {
  const section = home.match(/<section\b[^>]*id="ems".*?<\/section>/s)?.[0] ?? "";
  expect(section).toContain("Electro Music System");
  expect(section).toContain(RELEASE_LINK);
  expect(section).toContain(
    'href="https://www.youtube.com/watch?v=ZpetN8DMq_Q&amp;feature=youtu.be"',
  );
  expect(section).toContain(
    'data-video-embed="https://www.youtube-nocookie.com/embed/ZpetN8DMq_Q?',
  );
  expect(section).toContain('src="/img/ems-idea-to-groove.jpg"');
  for (const image of ["img/ems.png", "img/ems-idea-to-groove.jpg"]) {
    expect(statSync(join(outputDir, image)).size).toBeGreaterThan(0);
  }
});

test("both EMS players wait for interaction and support fullscreen", () => {
  const players = home.match(/<iframe\b[^>]*data-video-embed[^>]*>/g) ?? [];
  expect(players).toHaveLength(2);
  for (const player of players) {
    expect(player).not.toMatch(/\ssrc=/);
    expect(player).toContain("allowfullscreen");
  }
});
