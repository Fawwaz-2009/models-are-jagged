import * as Cloudflare from "alchemy/Cloudflare";
import { Context, Effect, Layer } from "effect";
import type { HttpServerRequest } from "effect/http/HttpServerRequest";
import { HttpServerResponse } from "effect/http";

/**
 * Edge rate limits, backed by Cloudflare Rate Limit bindings (period must be
 * 10 or 60 seconds; counters are local to a Cloudflare location and
 * eventually consistent: an abuse clamp, not an accounting system).
 *
 * Two tiers:
 *
 * - Global: every request the backend serves, keyed by client IP. A generous
 *   bad-actor clamp: high enough that an office behind one NAT never trips
 *   it, low enough to stop runaway scripts and floods. Deliberately keyed by
 *   IP despite the docs' general advice: the alternative (resolving the
 *   session before every request) costs more than the threat it removes.
 *
 * - Auth: the /api/auth surface (OTP send, sign-in), keyed by IP. Strict,
 *   because each request can cost a real email. Better Auth's own D1-backed
 *   per-route limits (config/auth.ts) sit underneath as the fine-grained,
 *   identity-keyed tier.
 *
 * namespaceId is ACCOUNT-global: two bindings sharing one id share
 * counters, across Workers and across apps. The ids derive from APP_SLUG,
 * so every project lands on its own namespaces without hand-picked
 * numbers colliding with sibling products on the same account.
 */
const slug = typeof process !== "undefined" ? (process.env.APP_SLUG ?? "app") : "app";
const slugSeed = [...slug].reduce((hash, character) => (hash * 31 + character.charCodeAt(0)) >>> 0, 7);
const namespaceId = (salt: number) => (slugSeed + salt) % 1_000_000;

export const GlobalRateLimit = Cloudflare.RateLimit("GlobalRateLimit", {
  namespaceId: namespaceId(1),
  simple: { limit: 300, period: 60 },
});

export const AuthRateLimit = Cloudflare.RateLimit("AuthRateLimit", {
  namespaceId: namespaceId(2),
  simple: { limit: 5, period: 60 },
});

/**
 * The client IP the backend should key on: the x-client-ip stamp the public
 * website applies at its proxy seam (overwriting anything a client sent),
 * falling back to the edge-set cf-connecting-ip, then a shared "unknown"
 * bucket when neither exists (local runs).
 */
export const clientIp = (request: HttpServerRequest): string => request.headers["x-client-ip"] ?? request.headers["cf-connecting-ip"] ?? "unknown";

/**
 * Fail-open: the limiter is an abuse clamp, so a broken binding lets the
 * request through rather than taking the API down. It is logged, never
 * silent: a broken binding must not look like a quiet day. Counters are
 * per location and eventual, so nothing may depend on this to hold.
 */
export const failOpen =
  (tier: string) =>
  <E, R>(limit: Effect.Effect<{ readonly success: boolean }, E, R>) =>
    limit.pipe(
      Effect.catch((error) =>
        Effect.logWarning(`The ${tier} rate limit is unavailable, so the request is allowed.`).pipe(
          Effect.annotateLogs({ error: String(error) }),
          Effect.as({ success: true }),
        ),
      ),
    );

const tooManyRequests = HttpServerResponse.text("Too Many Requests", {
  status: 429,
  headers: { "retry-after": "60" },
});

export class RateLimits extends Context.Service<RateLimits>()("RateLimits", {
  make: Effect.gen(function* () {
    // Resolved once at build; the limit() effects carry only the
    // request-scoped RuntimeContext alchemy serves per call.
    const globalLimiter = yield* GlobalRateLimit;
    const authLimiter = yield* AuthRateLimit;
    return {
      global: (key: string) => globalLimiter.limit({ key }).pipe(failOpen("global")),
      auth: (key: string) => authLimiter.limit({ key }).pipe(failOpen("auth")),
      tooManyRequests,
    };
  }),
}) {
  static readonly Live = Layer.effect(this, this.make).pipe(Layer.provide(Cloudflare.Workers.RateLimitBinding));
}
