// The pages with page Markdown: a path pattern, with or without a trailing
// slash, the Markdown URL it fills, and any other links the page sends.
const pages = [
  {
    path: /^\/$/,
    markdownUrl: "/index.md",
    links: ['</llms.txt>; rel="describedby"'],
  },
  { path: /^\/(docs|blog)\/?$/, markdownUrl: "/$1.md", links: [] },
  {
    path: /^\/(docs|blog)\/([\w-]+(?:\/[\w-]+)*)\/?$/,
    markdownUrl: "/$1/$2.md",
    links: [],
  },
];

/**
 * A page's Markdown URL, and the `Link` header naming it, or `undefined` for a
 * path without page Markdown.
 */
export function getPageMarkdownLink(pathname: string) {
  for (const { path, markdownUrl, links } of pages) {
    const match = path.exec(pathname);
    if (!match) continue;
    const url = markdownUrl.replace(/\$(\d)/g, (_, group) => match[group]);
    return {
      markdownUrl: url,
      link: [`<${url}>; rel="alternate"; type="text/markdown"`, ...links].join(
        ", ",
      ),
    };
  }
  return undefined;
}
