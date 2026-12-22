/**
 * What the public catalog may call a creator. The sign-in email is private:
 * email-code sign-up leaves the account name empty, and the catalog used to
 * fall back to the address, publishing it as the display name and deriving
 * the public handle from it. Only a name the person chose is ever shown.
 */
export const ANONYMOUS_NAME = "Anonymous artist";

const looksLikeAddress = (value: string): boolean => value.includes("@");

export const publicName = (name: string | null | undefined): string => {
  const trimmed = (name ?? "").trim();
  return trimmed.length === 0 || looksLikeAddress(trimmed) ? ANONYMOUS_NAME : trimmed;
};

export const handleBase = (name: string | null | undefined): string => {
  const shown = publicName(name);
  const slug = shown
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 24);
  return slug.length > 0 ? slug : "artist";
};

/** Generous: a curated catalog, not a file host. Re-publishing a run replaces it and never counts twice. */
export const MAX_PUBLICATIONS_PER_USER = 200;

export const exceedsPublicationCap = (existing: number, replacing: boolean): boolean => !replacing && existing >= MAX_PUBLICATIONS_PER_USER;
