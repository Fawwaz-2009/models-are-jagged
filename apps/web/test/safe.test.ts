import { describe, expect, test } from "bun:test";
import { safeRedirect } from "../src/lib/safe-redirect.ts";
import { acceptedImageMime, isFetchableImageUrl, safeToOpenDirectly } from "../src/lib/safe-media.ts";

describe("safeRedirect", () => {
  test("keeps same-site paths", () => {
    expect(safeRedirect("/")).toBe("/");
    expect(safeRedirect("/p/abc?x=1")).toBe("/p/abc?x=1");
  });

  test("refuses anything that leaves the site or runs script", () => {
    for (const bad of [
      "javascript:alert(1)",
      "//evil.example",
      "/\\evil.example",
      "https://evil.example",
      "data:text/html,x",
      "/\t/evil.example",
      "evil.example",
      "/a\\b",
    ]) {
      expect(safeRedirect(bad)).toBe("/");
    }
    expect(safeRedirect(undefined)).toBe("/");
  });
});

describe("generated media", () => {
  test("only images are accepted; SVG only where the run asked for it", () => {
    expect(acceptedImageMime("image/png", false)).toBe("image/png");
    expect(acceptedImageMime("text/html", false)).toBeNull();
    expect(acceptedImageMime("image/svg+xml", false)).toBeNull();
    expect(acceptedImageMime("image/svg+xml", true)).toBe("image/svg+xml");
    expect(acceptedImageMime("application/xml", true)).toBeNull();
  });

  test("a script-capable type never gets a direct link", () => {
    expect(safeToOpenDirectly("image/svg+xml")).toBe(false);
    expect(safeToOpenDirectly("text/html")).toBe(false);
    expect(safeToOpenDirectly(undefined)).toBe(false);
    expect(safeToOpenDirectly("image/webp")).toBe(true);
  });

  test("only https images are fetched", () => {
    expect(isFetchableImageUrl("https://cdn.example/x.png")).toBe(true);
    expect(isFetchableImageUrl("http://10.0.0.1/x.png")).toBe(false);
    expect(isFetchableImageUrl("file:///etc/passwd")).toBe(false);
  });
});
