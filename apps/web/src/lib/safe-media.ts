/**
 * Generated files are untrusted: a model (or a prompt injected into one)
 * chooses the bytes and the declared type. They are kept as images only.
 * A blob opened as a page runs as this app's origin, so a type that can
 * carry script (SVG, HTML, XML) never gets a direct link, and a type that is
 * not an image at all is refused when the file is received.
 */
const RASTER = new Set(["image/png", "image/jpeg", "image/webp", "image/gif"]);

/** The declared type of a generated file, or null when it is not an image we keep. */
export const acceptedImageMime = (mime: string, allowSvg: boolean): string | null => {
  const clean = mime.split(";")[0]?.trim().toLowerCase() ?? "";
  if (RASTER.has(clean)) return clean;
  if (allowSvg && clean === "image/svg+xml") return clean;
  return null;
};

/** True when opening the blob in its own tab cannot run script. */
export const safeToOpenDirectly = (mime: string | undefined): boolean => mime !== undefined && RASTER.has(mime.toLowerCase());

/** Remote fetches of a generated image are limited to https. */
export const isFetchableImageUrl = (url: string): boolean => {
  try {
    return new URL(url).protocol === "https:";
  } catch {
    return false;
  }
};
