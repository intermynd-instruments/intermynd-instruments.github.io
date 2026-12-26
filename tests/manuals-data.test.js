import { readFileSync } from "node:fs";

import { afterAll, beforeAll, describe, expect, test } from "vitest";

import manualData from "../src/manuals/manuals.11tydata.js";
import { buildSite, countOccurrences, removeDir } from "./helpers/build-site.js";

const displayVersion = manualData.eleventyComputed.displayVersion;

describe("manual display version", () => {
  test("uses the newest configured version for the latest manual", () => {
    expect(
      displayVersion({
        manualVersion: "latest",
        manuals: [{ version: "0.8" }, { version: "0.7" }],
      }),
    ).toBe("0.8");
  });

  test("keeps an explicitly selected historical version", () => {
    expect(
      displayVersion({
        manualVersion: "0.6",
        manuals: [{ version: "0.8" }, { version: "0.7" }],
      }),
    ).toBe("0.6");
  });

  test("fails clearly when the latest manual has no configured versions", () => {
    expect(() => displayVersion({ manualVersion: "latest", manuals: [] })).toThrow(
      "At least one manual version is required.",
    );
  });
});

describe("published DS-8 manuals", () => {
  /** @type {Array<{ version: string, url: string }>} */
  const manuals = JSON.parse(
    readFileSync(new URL("../src/_data/manuals.json", import.meta.url), "utf8"),
  );
  let outputDir = "";
  /** @type {Map<string, string>} */
  let pages;

  beforeAll(async () => {
    // Match the CLI's relative input so Eleventy loads manuals.11tydata.js.
    ({ outputDir, pages } = await buildSite("build", "src"));
  }, 120_000);

  afterAll(() => removeDir(outputDir));

  test("latest and the newest version share an article but select their own URLs", () => {
    const latest = pages.get("ds8/manual.html") ?? "";
    const [newest] = manuals;
    if (!newest) throw new Error("Expected at least one published manual");
    const versioned = pages.get(newest.url.slice(1)) ?? "";
    const article = latest.match(/<article class="manual-article">.*?<\/article>/s)?.[0] ?? "";
    expect(article).toContain('id="quick-reference"');
    expect(versioned).toContain(article);
    expect(latest).toContain(`Read v${newest.version}`);
    expect(latest).toContain('<option value="/ds8/manual.html" selected');
    expect(versioned).toContain(`<option value="${newest.url}" selected`);
  });

  test("every version in the selector has its own working page", () => {
    const latest = pages.get("ds8/manual.html") ?? "";
    for (const { version, url } of manuals) {
      expect(latest).toContain(`<option value="${url}">v${version}</option>`);
      const page = pages.get(url.slice(1)) ?? "";
      expect(page).toContain(`Read v${version}`);
      expect(page).toContain(`<option value="${url}" selected`);
      expect(countOccurrences(page, "<option value=")).toBe(manuals.length + 1);
    }
  });

  test("v0.9 links to the new workflows and every fragment has one destination", () => {
    const manual = pages.get("ds8-manual-v0.9.html") ?? "";
    for (const id of ["midi-tracks", "phrase-mode", "one-shot-banks", "dj-midi-mapping"]) {
      expect(manual).toContain(`href="#${id}"`);
    }
    for (const [, id] of manual.matchAll(/href="#([^"]+)"/g)) {
      expect(countOccurrences(manual, `id="${id}"`), id).toBe(1);
    }
  });
});
