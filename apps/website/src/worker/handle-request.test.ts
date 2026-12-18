import { expect, test } from "vitest";

import { handleRequest } from "./handle-request";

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
  "/cloud": { body: "<h1>Cloud</h1>", type: "text/html; charset=utf-8" },
};

// Serves `files` by path, as Workers Static Assets serves the build's output.
const assets = {
  fetch: async (input: Request | string) => {
    const request = typeof input == "string" ? new Request(input) : input;
    const file = files[new URL(request.url).pathname];
    if (!file) return new Response("Not found", { status: 404 });
    return new Response(request.method == "HEAD" ? null : file.body, {
      headers: { "Content-Type": file.type },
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
