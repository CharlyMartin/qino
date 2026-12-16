/**
 * An entry page's path: `pattern`, such as `"/blog/{slug}"`, with its `{slug}`
 * replaced by `slug`, each segment URL-encoded. A tree's slug keeps its
 * slashes: `"guides/q&a"` fills `"/docs/{slug}"` as `"/docs/guides/q%26a"`.
 */
export function fillEntryPagePath(pattern: string, slug: string) {
  const encoded = slug.split("/").map(encodeURIComponent).join("/");
  return pattern.replace("{slug}", encoded);
}
