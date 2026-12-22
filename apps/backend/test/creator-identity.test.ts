import { describe, expect, test } from "bun:test";
import { ANONYMOUS_NAME, exceedsPublicationCap, handleBase, MAX_PUBLICATIONS_PER_USER, publicName } from "../src/domain/creator-identity.ts";

describe("public creator identity", () => {
  test("an email address is never shown or turned into a handle", () => {
    expect(publicName("someone@example.org")).toBe(ANONYMOUS_NAME);
    expect(publicName("")).toBe(ANONYMOUS_NAME);
    expect(handleBase("someone@example.org")).not.toContain("someone");
    expect(handleBase(undefined)).toBe("anonymous-artist");
  });

  test("a chosen name is kept", () => {
    expect(publicName("  Ada Lovelace ")).toBe("Ada Lovelace");
    expect(handleBase("Ada Lovelace")).toBe("ada-lovelace");
  });
});

describe("publication cap", () => {
  test("blocks new publications at the cap but never a replacement", () => {
    expect(exceedsPublicationCap(MAX_PUBLICATIONS_PER_USER - 1, false)).toBe(false);
    expect(exceedsPublicationCap(MAX_PUBLICATIONS_PER_USER, false)).toBe(true);
    expect(exceedsPublicationCap(MAX_PUBLICATIONS_PER_USER, true)).toBe(false);
  });
});
