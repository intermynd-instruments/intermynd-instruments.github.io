import { existsSync, statSync } from "node:fs";
import { join } from "node:path";

import { expect, test } from "vitest";

import { buildSite, removeDir } from "./helpers/build-site.js";

test("the four-product catalog offers an on-demand EMS video and a direct YouTube link", async () => {
  const { outputDir, pages } = await buildSite("build");
  try {
    const home = pages.get("index.html") ?? "";
    expect(home).toContain('href="#ems"');

    const products = home.match(/<section\b[^>]*id="products".*?<\/section>/s)?.[0] ?? "";
    const names = Array.from(products.matchAll(/<h3\b[^>]*>(.*?)<\/h3>/gs), (match) => match[1]);
    expect(names).toEqual(["DS-8 Drumstream", "Trackspace", "Polydeck", "EMS"]);
    expect(home).not.toContain("Kaiser-1");
    expect(home).toContain('href="#polydeck"');
    expect(products).toContain('id="polydeck"');

    const preview = products.match(/<article\b[^>]*id="ems".*?<\/article>/s)?.[0] ?? "";
    expect(preview).toContain("Electro Music System");
    expect(preview).toContain("Preview");

    expect(preview).toContain('src="/img/ems.png"');
    expect(statSync(join(outputDir, "img/ems.png")).size).toBeGreaterThan(0);
    expect(preview).not.toContain("<audio");
    expect(existsSync(join(outputDir, "img/ems-undertow.mp3"))).toBe(false);

    expect(preview).toContain(
      'href="https://www.youtube.com/watch?v=TKniclDi1II&amp;lc=UgxDndSZKqrJUIJl9o14AaABAg"',
    );
    const player = preview.match(/<iframe\b[^>]*>/)?.[0] ?? "";
    expect(player).toContain(
      'data-video-embed="https://www.youtube-nocookie.com/embed/TKniclDi1II?',
    );
    expect(player).not.toMatch(/\ssrc=/);
    expect(player).toContain("allowfullscreen");
  } finally {
    removeDir(outputDir);
  }
});
