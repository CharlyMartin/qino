import { notFound } from "@tanstack/react-router";

/** Throws `notFound()` unless `slugs` holds `slug`. */
export function assertPostSlug(slugs: Array<string> | undefined, slug: string) {
  if (!slugs?.includes(slug)) throw notFound();
}
