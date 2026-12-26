import { existsSync, statSync } from "node:fs";
import { join } from "node:path";

import { afterAll, beforeAll, expect, test } from "vitest";

import { buildSite, countOccurrences, removeDir } from "./helpers/build-site.js";

let outputDir = "";
let product = "";
let home = "";

beforeAll(async () => {
  const site = await buildSite("build");
  outputDir = site.outputDir;
  product = site.pages.get("ds8.html") ?? "";
  home = site.pages.get("index.html") ?? "";
}, 120_000);

afterAll(() => removeDir(outputDir));

test("the catalog and DS-8 page describe PS Vita homebrew, including share previews", () => {
  for (const html of [home, product]) {
    expect(html).not.toMatch(/modified (?:PS|PlayStation) Vita/i);
    expect(html).toMatch(/<main\b.*?homebrew.*?<\/main>/is);
  }
  for (const field of ["description", "og:description", "twitter:description"]) {
    expect(product).toMatch(new RegExp(`"${field}" content="[^"]*homebrew[^"]*PS Vita`, "i"));
  }
  expect(product).toContain("eight audio tracks, eight MIDI tracks");
  expect(product).toContain('href="/ds8/manual.html"');
  expect(product).toContain('href="https://intermynd-instruments.itch.io/ds-8"');
  for (const [, id] of product.matchAll(/href="#([^"]+)"/g)) {
    expect(countOccurrences(product, `id="${id}"`), id).toBe(1);
  }
});

test("the build publishes the current preview and omits the retired videos", () => {
  expect(home).toContain('src="/img/ds8-grid.jpg"');
  expect(product).toMatch(/<video[^>]*poster="\/img\/ds8-grid.jpg"[^>]*muted[^>]*preload="none"/);
  for (const file of [
    "ds8-grid.jpg",
    "ds8-dj.webp",
    "ds8-walkthrough.webp",
    "ds8-preview.mp4",
    "ds8-preview.webm",
  ]) {
    expect(product).toContain(`/img/${file}`);
    expect(statSync(join(outputDir, "img", file)).size).toBeGreaterThan(0);
  }
  expect(existsSync(join(outputDir, "assets/ds8-shell.svg"))).toBe(true);
  for (const file of ["vid.mp4", "vid.webm", "ds8-slicer.jpg"]) {
    expect(existsSync(join(outputDir, "img", file))).toBe(false);
  }
});

test("v0.9 chapters share their start times with the direct YouTube links", () => {
  const video = "gSUjSdJLSjo";
  expect(product).not.toContain("<iframe");
  expect(product).toContain(`data-video-embed="https://www.youtube-nocookie.com/embed/${video}?`);
  expect(product).toContain(`href="https://www.youtube.com/watch?v=${video}" data-start="0"`);
  const starts = [12, 115, 149, 194, 253, 297, 347, 421, 448, 478];
  expect(countOccurrences(product, "data-start=")).toBe(starts.length + 1);
  for (const start of starts) {
    const url = `https://www.youtube.com/watch?v=${video}&amp;t=${start}s`;
    expect(product).toContain(`href="${url}" data-start="${start}"`);
  }
  expect(product).toContain("<span>7:01</span> USB Host Mode");
});
