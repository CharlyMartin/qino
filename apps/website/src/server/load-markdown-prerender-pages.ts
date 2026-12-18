type MarkdownPathsModule = typeof import("./get-markdown-paths");

/**
 * Start's prerender pages for every page's Markdown, kept out of the sitemap.
 * Loads `getMarkdownPaths` through jiti, as `qino build` loads `qino/`: in
 * this workspace `@qino/cms` resolves to its TypeScript source, which Node
 * can't import from the Vite config.
 */
export async function loadMarkdownPrerenderPages() {
  const { createJiti } = await import("jiti");
  const { getMarkdownPaths } = await createJiti(
    import.meta.url,
  ).import<MarkdownPathsModule>("./get-markdown-paths.ts");
  return (await getMarkdownPaths()).map((path) => ({
    path,
    sitemap: { exclude: true },
  }));
}
