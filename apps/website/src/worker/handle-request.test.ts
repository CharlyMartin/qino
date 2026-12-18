import { expect, test } from "vitest";

import { type Assets, handleRequest } from "./handle-request";

type StaticFile = { body: string; type: string };

const files: Record<string, StaticFile> = {
  "/": { body: "<h1>qino</h1>", type: "text/html; charset=utf-8" },
  "/index.md": { body: "# qino\n", type: "text/markdown; charset=utf-8" },
  "/docs": { body: "<h1>Docs</h1>", type: "text/html; charset=utf-8" },
  "/docs.md": { body: "# Docs\n", type: "text/markdown; charset=utf-8" },
  "/docs/guide/cli": { body: "<h1>CLI</h1>", type: "text/html; charset=utf-8" },
  "/docs/guide/cli.md": {
    body: "# CLI\n",
    type: "text/markdown; charset=utf-8",
  },
  "/blog/hello": { body: "<h1>Hello</h1>", type: "text/html; charset=utf-8" },
  "/blog/hello.md": { body: "# Hello\n", type: "text/markdown; charset=utf-8" },
  "/cloud": { body: "<h1>Cloud</h1>", type: "text/html; charset=utf-8" },
  "/404": { body: "<h1>Page not found</h1>", type: "text/html; charset=utf-8" },
  "/docs/404": {
    body: "<h1>Docs page not found</h1>",
    type: "text/html; charset=utf-8",
  },
  "/blog/404": {
    body: "<h1>Post not found</h1>",
    type: "text/html; charset=utf-8",
  },
};

// Serves `files` by path, as Workers Static Assets serves the build's output
// with `drop-trailing-slash`.
const assets: Assets = {
  fetch: async (input) => {
    const request = typeof input == "string" ? new Request(input) : input;
    const url = new URL(request.url);
    if (url.pathname != "/" && url.pathname.endsWith("/")) {
      url.pathname = url.pathname.slice(0, -1);
      return Response.redirect(url, 307);
    }
    const file = files[url.pathname];
    if (!file) return new Response("Not found", { status: 404 });
    if (request.method != "GET" && request.method != "HEAD") {
      return new Response(null, { status: 405 });
    }
    if (request.headers.get("If-None-Match") == `"${url.pathname}"`) {
      return new Response(null, { status: 304 });
    }
    return new Response(request.method == "HEAD" ? null : file.body, {
      headers: {
        "Content-Type": file.type,
        "Content-Length": String(file.body.length),
        "Cache-Control": "public, max-age=0, must-revalidate",
        ETag: `"${url.pathname}"`,
      },
    });
  },
};

function get(path: string, accept?: string, method = "GET") {
  const headers = accept ? { Accept: accept } : undefined;
  return handleRequest(
    new Request(`https://www.qino.works${path}`, { method, headers }),
    assets,
  );
}

test("a page answers with its HTML, varying on Accept and linking its Markdown URL", async () => {
  const response = await get("/docs/guide/cli", "text/html,*/*;q=0.8");

  expect(response.status).toBe(200);
  expect(response.headers.get("Content-Type")).toBe("text/html; charset=utf-8");
  expect(await response.text()).toBe("<h1>CLI</h1>");
  expect(response.headers.get("Vary")).toBe("Accept");
  expect(response.headers.get("Link")).toBe(
    '</docs/guide/cli.md>; rel="alternate"; type="text/markdown"',
  );
});

test("a page answers with its page Markdown when Accept prefers it", async () => {
  const response = await get("/docs/guide/cli", "text/markdown");

  expect(response.status).toBe(200);
  expect(response.headers.get("Content-Type")).toBe(
    "text/markdown; charset=utf-8",
  );
  expect(await response.text()).toBe("# CLI\n");
  expect(response.headers.get("Vary")).toBe("Accept");
  expect(response.headers.get("Link")).toBe(
    '</docs/guide/cli.md>; rel="alternate"; type="text/markdown"',
  );
});

test("the homepage also links llms.txt", async () => {
  const response = await get("/", "text/html");

  expect(await response.text()).toBe("<h1>qino</h1>");
  expect(response.headers.get("Link")).toBe(
    '</index.md>; rel="alternate"; type="text/markdown", </llms.txt>; rel="describedby"',
  );
});

test("an index page answers with its page Markdown at its own path", async () => {
  const response = await get("/docs", "text/markdown");

  expect(await response.text()).toBe("# Docs\n");
  expect(response.headers.get("Link")).toBe(
    '</docs.md>; rel="alternate"; type="text/markdown"',
  );
});

test("a path without a page answers with the Markdown 404 when Accept prefers Markdown", async () => {
  const response = await get("/nope", "text/markdown");

  expect(response.status).toBe(404);
  expect(response.headers.get("Content-Type")).toBe(
    "text/markdown; charset=utf-8",
  );
  expect(await response.text()).toContain(
    "[llms.txt](https://www.qino.works/llms.txt)",
  );
});

test("a page whose Markdown URL wasn't prerendered answers with the Markdown 404", async () => {
  const response = await get("/docs/nope", "text/markdown");

  expect(response.status).toBe(404);
  expect(response.headers.get("Content-Type")).toBe(
    "text/markdown; charset=utf-8",
  );
});

test("a path without page Markdown answers with its file, without Link or Vary", async () => {
  const response = await get("/cloud", "text/markdown");

  expect(await response.text()).toBe("<h1>Cloud</h1>");
  expect(response.headers.get("Link")).toBeNull();
  expect(response.headers.get("Vary")).toBeNull();
});

test("Accept's q-values are weighed, not its order", async () => {
  const response = await get(
    "/docs/guide/cli",
    "text/markdown;q=0.5, text/html",
  );

  expect(await response.text()).toBe("<h1>CLI</h1>");
});

test("HEAD gets GET's status and headers, without a body", async () => {
  const response = await get("/docs/guide/cli", "text/markdown", "HEAD");

  expect(response.status).toBe(200);
  expect(response.headers.get("Content-Type")).toBe(
    "text/markdown; charset=utf-8",
  );
  expect(response.headers.get("Link")).toBe(
    '</docs/guide/cli.md>; rel="alternate"; type="text/markdown"',
  );
  expect(await response.text()).toBe("");
});

test("a Markdown URL with a trailing slash redirects to the Markdown URL", async () => {
  const response = await get("/docs/guide/cli.md/");

  expect(response.status).toBe(307);
  expect(response.headers.get("Location")).toBe(
    "https://www.qino.works/docs/guide/cli.md",
  );
});

test("a post answers with its page Markdown when Accept prefers it", async () => {
  const response = await get("/blog/hello", "text/markdown");

  expect(await response.text()).toBe("# Hello\n");
  expect(response.headers.get("Link")).toBe(
    '</blog/hello.md>; rel="alternate"; type="text/markdown"',
  );
});

test("a page's trailing-slash form redirects to the page, whatever Accept says", async () => {
  const response = await get("/docs/guide/cli/", "text/markdown");

  expect(response.status).toBe(307);
  expect(response.headers.get("Location")).toBe(
    "https://www.qino.works/docs/guide/cli",
  );
});

test("a page path without a page answers 404, varying on Accept but linking nothing", async () => {
  const html = await get("/docs/nope", "text/html");
  const markdown = await get("/docs/nope", "text/markdown");

  expect(html.status).toBe(404);
  expect(html.headers.get("Vary")).toBe("Accept");
  expect(html.headers.get("Link")).toBeNull();
  expect(markdown.status).toBe(404);
  expect(markdown.headers.get("Link")).toBeNull();
});

test("an unknown path's HTML 404 varies on Accept, as its Markdown 404 does", async () => {
  const response = await get("/nope", "text/html");

  expect(response.status).toBe(404);
  expect(response.headers.get("Vary")).toBe("Accept");
});

test("negotiated page Markdown keeps its file's caching headers and length", async () => {
  const response = await get("/docs/guide/cli", "text/markdown", "HEAD");

  expect(response.headers.get("Cache-Control")).toBe(
    "public, max-age=0, must-revalidate",
  );
  expect(response.headers.get("ETag")).toBe('"/docs/guide/cli.md"');
  expect(response.headers.get("Content-Length")).toBe("6");
});

test("a request that isn't GET or HEAD isn't negotiated", async () => {
  const response = await get("/docs/guide/cli", "text/markdown", "POST");

  expect(response.status).toBe(405);
});

test("an unknown path answers 404 with the nearest not-found page", async () => {
  const cases = [
    ["/docs/nope", "<h1>Docs page not found</h1>"],
    ["/docs/a/b/nope", "<h1>Docs page not found</h1>"],
    ["/blog/nope", "<h1>Post not found</h1>"],
    ["/nope", "<h1>Page not found</h1>"],
    ["/docsy/nope", "<h1>Page not found</h1>"],
  ];

  for (const [path, body] of cases) {
    const response = await get(path, "text/html,*/*;q=0.8");

    expect(response.status, path).toBe(404);
    expect(response.headers.get("Content-Type"), path).toBe(
      "text/html; charset=utf-8",
    );
    expect(response.headers.get("Vary"), path).toBe("Accept");
    expect(await response.text(), path).toBe(body);
  }
});

test("a HEAD request for an unknown path answers 404 without a body", async () => {
  const response = await get("/docs/nope", undefined, "HEAD");

  expect(response.status).toBe(404);
  expect(await response.text()).toBe("");
});

test("a not-found page's own URL answers 404 too", async () => {
  for (const path of ["/404", "/docs/404", "/blog/404"]) {
    const response = await get(path, "text/html,*/*;q=0.8");

    expect(response.status, path).toBe(404);
    expect(response.headers.get("Link"), path).toBeNull();
  }
});

test("a 404 ignores the not-found page's validators, so it never answers 304", async () => {
  for (const path of ["/docs/nope", "/docs/404"]) {
    const response = await handleRequest(
      new Request(`https://www.qino.works${path}`, {
        headers: { "If-None-Match": '"/docs/404"' },
      }),
      assets,
    );

    expect(response.status, path).toBe(404);
    expect(await response.text(), path).toBe("<h1>Docs page not found</h1>");
    expect(response.headers.get("ETag"), path).toBeNull();
  }
});
