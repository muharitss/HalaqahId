import { describe, it, expect } from "vitest";
import fs from "fs";
import path from "path";

describe("Feature 69: PWA offline page & service worker", () => {
  it("public/offline.html and public/sw.js have valid markup/CSS and exclude authenticated bootstrap cache", () => {
    const offlineHtml = fs.readFileSync(
      path.resolve(__dirname, "../public/offline.html"),
      "utf8"
    );
    expect(offlineHtml).not.toContain("className=");
    expect(offlineHtml).toContain('class="container"');
    expect(offlineHtml).not.toContain("1px border border");
    expect(offlineHtml).toContain("prefers-color-scheme: dark");

    const swJs = fs.readFileSync(
      path.resolve(__dirname, "../public/sw.js"),
      "utf8"
    );
    expect(swJs).not.toContain("/api/sync/bootstrap");
    expect(swJs).toContain("halaqahid-offline-cache-v3");
    expect(swJs).toContain("status: 503");
  });
});
