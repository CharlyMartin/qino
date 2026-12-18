import { negotiateMarkdown } from "@qino/cms";

import { getPageMarkdownLink } from "./get-page-markdown-link";

export type Assets = {
  fetch: (input: Request | string) => Promise<Response>;
};

/** Serves the prerendered site, negotiating Markdown on pages that have it. */
export async function handleRequest(request: Request, assets: Assets) {
  const url = new URL(request.url);
  // A Markdown URL's trailing-slash form redirects to it, as a page's does.
  if (url.pathname.endsWith(".md/")) {
    url.pathname = url.pathname.replace(/\/+$/, "");
    return Response.redirect(url, 307);
  }
  if (request.method != "GET" && request.method != "HEAD") {
    return assets.fetch(request);
  }

  const page = getPageMarkdownLink(url.pathname);
  // Non-null when the request wants Markdown, whatever its loader returns.
  const wantsMarkdown = await negotiateMarkdown(request, async () => "");

  let answer: Response;
  if (page && wantsMarkdown) {
    // The Markdown file's own response, with its caching headers and length.
    const markdownUrl = new URL(page.markdownUrl, url);
    const file = await assets.fetch(new Request(markdownUrl, request));
    answer = file.ok
      ? file
      : ((await negotiateMarkdown(request, async () => null)) ?? file);
  } else {
    answer = await assets.fetch(request);
    if (answer.status == 404 && wantsMarkdown) {
      answer = (await negotiateMarkdown(request, async () => null)) ?? answer;
    }
  }
  // A page's answer, and a 404, depend on Accept. Other files don't.
  if (!page && answer.status != 404) return answer;

  const response = new Response(answer.body, answer);
  response.headers.set("Vary", "Accept");
  if (page && answer.ok) response.headers.set("Link", page.link);
  return response;
}
