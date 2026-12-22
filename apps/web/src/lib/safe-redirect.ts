/**
 * Where to send someone after sign-in. The target comes from the URL, so it
 * must stay on this site: only a plain absolute path is accepted. Anything
 * else (another host, `//host`, `/\host`, `javascript:` and similar schemes,
 * control characters) falls back to the studio's home.
 */
export const safeRedirect = (value: string | undefined | null): string => {
  if (typeof value !== "string" || value.length === 0 || value.length > 512) return "/";
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return "/";
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u001f\u007f\\]/.test(value)) return "/";
  return value;
};
