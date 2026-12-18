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

  const page = getPageMarkdownLink(url.pathname);
  if (!page) {
    const asset = await assets.fetch(request);
    if (asset.status != 404) return asset;
    return (await negotiateMarkdown(request, async () => null)) ?? asset;
  }

  const markdown = await negotiateMarkdown(request, async () => {
    const file = await assets.fetch(
      new URL(page.markdownUrl, request.url).href,
    );
    return file.ok ? file.text() : null;
  });
  const answer = markdown ?? (await assets.fetch(request));

  const response = new Response(answer.body, answer);
  response.headers.set("Vary", "Accept");
  response.headers.set("Link", page.link);
  return response;
}
