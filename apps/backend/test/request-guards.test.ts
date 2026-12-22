import { describe, expect, test } from "bun:test";
import { isCrossSiteWrite, readLimitedText } from "../config/request-guards.ts";

const url = "https://studio.example.dev/api/publish";

describe("isCrossSiteWrite", () => {
  test("a write from a sibling host of the same site is refused", () => {
    expect(isCrossSiteWrite("POST", { "sec-fetch-site": "same-site" }, url)).toBe(true);
    expect(isCrossSiteWrite("POST", { "sec-fetch-site": "cross-site" }, url)).toBe(true);
    expect(isCrossSiteWrite("DELETE", { "sec-fetch-site": "same-site" }, url)).toBe(true);
  });

  test("a write from the app's own pages passes", () => {
    expect(isCrossSiteWrite("POST", { "sec-fetch-site": "same-origin" }, url)).toBe(false);
    expect(isCrossSiteWrite("POST", { origin: "https://studio.example.dev" }, url)).toBe(false);
  });

  test("without Sec-Fetch-Site, a foreign Origin is refused", () => {
    expect(isCrossSiteWrite("POST", { origin: "https://other-pr.example.dev" }, url)).toBe(true);
    expect(isCrossSiteWrite("POST", { origin: "null" }, url)).toBe(true);
  });

  test("reads and header-less clients are unaffected", () => {
    expect(isCrossSiteWrite("GET", { "sec-fetch-site": "cross-site" }, url)).toBe(false);
    expect(isCrossSiteWrite("POST", {}, url)).toBe(false);
  });
});

describe("readLimitedText", () => {
  const stream = (...parts: string[]) =>
    new ReadableStream<Uint8Array>({
      start(controller) {
        for (const part of parts) controller.enqueue(new TextEncoder().encode(part));
        controller.close();
      },
    });

  test("returns the text when within the limit", async () => {
    expect(await readLimitedText(stream("ab", "cd"), 4)).toBe("abcd");
  });

  test("returns null once the body passes the limit, whatever Content-Length said", async () => {
    expect(await readLimitedText(stream("ab", "cde"), 4)).toBeNull();
  });
});
