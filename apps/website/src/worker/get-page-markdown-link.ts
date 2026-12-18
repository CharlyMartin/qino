type Page = { path: RegExp; markdownUrl: string; links?: Array<string> };

// The pages with page Markdown: a path pattern, the Markdown URL it fills, and
// any other links the page sends. A trailing-slash form isn't a page: the
// static assets redirect it to the page.
const pages: Array<Page> = [
  {
    path: /^\/$/,
    markdownUrl: "/index.md",
    links: ['</llms.txt>; rel="describedby"'],
  },
  { path: /^\/(docs|blog)$/, markdownUrl: "/$1.md" },
  {
    path: /^\/(docs|blog)\/([\w-]+(?:\/[\w-]+)*)$/,
    markdownUrl: "/$1/$2.md",
  },
];

/**
 * A page's Markdown URL, and the `Link` header naming it, or `undefined` for a
 * path without page Markdown.
 */
export function getPageMarkdownLink(pathname: string) {
  const page = pages.find(({ path }) => path.test(pathname));
  if (!page) return undefined;
  const markdownUrl = pathname.replace(page.path, page.markdownUrl);
  const links = [
    `<${markdownUrl}>; rel="alternate"; type="text/markdown"`,
    ...(page.links ?? []),
  ];
  return { markdownUrl, link: links.join(", ") };
}
