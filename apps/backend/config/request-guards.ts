/**
 * Guards for the raw routes that sit outside better-auth (publish, unpublish).
 * better-auth checks the Origin of its own POSTs; these routes read the same
 * session cookie, so they need the same protection.
 */

type Headers = Readonly<Record<string, string | undefined>>;

/**
 * True when a state-changing request was sent by a page on another origin.
 * The cookie is SameSite=Lax, which still travels with a simple POST from any
 * host of the same site (every preview shares the registrable domain), so the
 * browser's own signals decide: `Sec-Fetch-Site` when present, else `Origin`.
 * Clients that send neither (curl, server code) carry no ambient cookie.
 */
export const isCrossSiteWrite = (method: string, headers: Headers, requestUrl: string): boolean => {
  const upper = method.toUpperCase();
  if (upper === "GET" || upper === "HEAD" || upper === "OPTIONS") return false;
  const site = headers["sec-fetch-site"];
  if (site !== undefined) return site !== "same-origin" && site !== "none";
  const origin = headers["origin"];
  if (origin === undefined) return false;
  try {
    return new URL(origin).host !== new URL(requestUrl, "http://backend").host;
  } catch {
    return true;
  }
};

/** Read a request body as text, refusing anything past `limit` bytes without buffering it all. */
export const readLimitedText = async (body: ReadableStream<Uint8Array> | null, limit: number): Promise<string | null> => {
  if (!body) return "";
  const reader = body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > limit) {
      await reader.cancel().catch(() => undefined);
      return null;
    }
    chunks.push(value);
  }
  const merged = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder().decode(merged);
};
