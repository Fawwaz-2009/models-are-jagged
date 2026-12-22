import { describe, expect, test } from "bun:test";
import { Effect } from "effect";
import { failOpen } from "../config/rate-limit.ts";

describe("failOpen", () => {
  test("a failing limiter allows the request (and logs) instead of throwing", async () => {
    const result = await Effect.runPromise(Effect.fail("binding missing").pipe(failOpen("auth")));
    expect(result.success).toBe(true);
  });
  test("a working limiter's answer is kept", async () => {
    expect((await Effect.runPromise(Effect.succeed({ success: false }).pipe(failOpen("auth")))).success).toBe(false);
  });
});
