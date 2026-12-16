import nodePath from "node:path";

import { configV1Schema } from "@qino/tooling";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { z } from "zod";

import { QinoConfigMarker } from "../../data/globals";
import { initQino } from "../../runtime/qino/init-qino";
import { createConfigFile } from "./create-config-file";

const cwd = nodePath.resolve("/project");
const cloud = {
  publish: { mode: "open_pull_request", reviewBeforePublish: true },
} as const;

beforeEach(() => {
  vi.spyOn(process, "cwd").mockReturnValue(cwd);
});

afterEach(() => {
  vi.restoreAllMocks();
});

function setup() {
  const qino = initQino({
    contentFolder: "src/content",
    mediaFolder: "public",
    cli: { check: { localAssetReferences: false } },
    cloud,
  });
  const schema = z.object({ title: z.string() });

  return {
    context: qino[QinoConfigMarker],
    collections: [
      qino.defineCollection({ directory: "posts", schema, extension: ".md" }),
      qino.defineCollection({
        directory: "authors",
        schema,
        extension: ".json",
      }),
    ],
    items: [qino.defineItem({ file: "pages/home.md", schema })],
    trees: [
      qino.defineTree({
        directory: "docs",
        schema,
        extension: ".mdx",
        titleField: "title",
      }),
    ],
  };
}

describe("createConfigFile", () => {
  test("serializes a sorted, pretty-printed config", () => {
    const content = createConfigFile(setup());
    const json = JSON.parse(content);

    expect(content).toBe(`${JSON.stringify(json, null, 2)}\n`);
    expect(json).toMatchObject({
      version: 1,
      config: { contentFolder: "src/content", mediaFolder: "public" },
      cloud: {
        publish: {
          mode: "open_pull_request",
          reviewBeforePublish: { bypassIfAdmin: false },
          branchPrefix: "qino/",
        },
      },
    });
    expect(Object.keys(json)).toEqual([
      "version",
      "config",
      "cloud",
      "collections",
      "items",
      "trees",
    ]);
    expect(Object.keys(json.config)).toEqual(["contentFolder", "mediaFolder"]);
    expect(Object.keys(json.collections)).toEqual(["authors", "posts"]);
    expect(Object.keys(json.items)).toEqual(["pages/home.md"]);
    expect(Object.keys(json.trees)).toEqual(["docs"]);
  });

  test("is deterministic", () => {
    expect(createConfigFile(setup())).toBe(createConfigFile(setup()));
  });

  test("writes config folders relative to cwd", () => {
    const qino = initQino({
      contentFolder: nodePath.join(cwd, "content"),
      mediaFolder: nodePath.join(cwd, "..", "shared", "public"),
      cloud,
    });

    const json = JSON.parse(
      createConfigFile({ context: qino[QinoConfigMarker] }),
    );
    expect(json.config).toEqual({
      contentFolder: "content",
      mediaFolder: "../shared/public",
    });
  });

  test("writes the site URL as its origin, after the folders", () => {
    const qino = initQino({
      contentFolder: "content",
      mediaFolder: "public",
      siteUrl: "https://example.com/",
      cloud,
    });

    const json = JSON.parse(
      createConfigFile({ context: qino[QinoConfigMarker] }),
    );
    expect(Object.entries(json.config)).toEqual([
      ["contentFolder", "content"],
      ["mediaFolder", "public"],
      ["siteUrl", "https://example.com"],
    ]);
  });

  test("requires cloud in initQino", () => {
    const qino = initQino({ contentFolder: "content", mediaFolder: "public" });

    expect(() => createConfigFile({ context: qino[QinoConfigMarker] })).toThrow(
      "config.json requires `cloud` in initQino.",
    );
  });

  test("writes empty sections without primitives", () => {
    const json = JSON.parse(createConfigFile({ context: setup().context }));

    expect(json).toMatchObject({ collections: {}, items: {}, trees: {} });
  });

  describe("page paths", () => {
    function setupPages() {
      const qino = initQino({
        contentFolder: "content",
        mediaFolder: "public",
        siteUrl: "https://example.com",
        cloud,
      });
      const schema = z.object({ title: z.string() });
      const params = {
        context: qino[QinoConfigMarker],
        collections: [
          qino.defineCollection({
            directory: "posts",
            schema,
            extension: ".md",
            pages: {
              index: "/blog",
              entry: "/blog/{slug}",
              title: "Blog",
              llmsFull: false,
            },
          }),
        ],
        trees: [
          qino.defineTree({
            directory: "docs",
            schema,
            extension: ".mdx",
            titleField: "title",
            pages: { index: "/docs", entry: "/docs/{slug}/", title: "Docs" },
          }),
        ],
      };
      return { qino, schema, params };
    }

    test("writes the entry page's path of a collection and a tree with pages, and only it", () => {
      const { params } = setupPages();
      const json = JSON.parse(createConfigFile(params));

      expect(json.collections.posts.pages).toEqual({ entry: "/blog/{slug}" });
      expect(json.trees.docs.pages).toEqual({ entry: "/docs/{slug}/" });
      expect(configV1Schema.parse(json)).toEqual(json);
    });

    test("writes the page path of an item with page, in both forms", () => {
      const { qino, schema } = setupPages();
      const json = JSON.parse(
        createConfigFile({
          context: qino[QinoConfigMarker],
          items: [
            qino.defineItem({ file: "about.md", schema, page: "/about" }),
            qino.defineItem({
              file: "home.md",
              schema,
              page: { path: "/", markdownComponents: {} },
            }),
          ],
        }),
      );

      expect(json.items["about.md"].page).toBe("/about");
      expect(json.items["home.md"].page).toBe("/");
      expect(configV1Schema.parse(json)).toEqual(json);
    });

    test("writes none for primitives without them", () => {
      const json = JSON.parse(createConfigFile(setup()));

      for (const primitive of [
        json.collections.posts,
        json.collections.authors,
        json.trees.docs,
      ]) {
        expect(primitive).not.toHaveProperty("pages");
      }
      expect(json.items["pages/home.md"]).not.toHaveProperty("page");
      expect(configV1Schema.parse(json)).toEqual(json);
    });
  });

  test("matches the cloud UI's schema, without unknown keys", () => {
    const qino = initQino({
      contentFolder: "content",
      mediaFolder: "public",
      siteUrl: "https://example.com",
      cloud: {
        publish: {
          mode: "commit_to_default_branch",
          reviewBeforePublish: false,
        },
      },
    });
    const schema = z.object({
      title: z.string(),
      author: z.string(),
      editor: z.string(),
      cover: z.string(),
    });
    const authors = qino.defineCollection({
      directory: "authors",
      schema,
      extension: ".json",
    });
    const posts = qino.defineCollection({
      directory: "posts",
      schema,
      extension: ".md",
      relations: {
        author: () => authors,
        editor: { target: () => authors, parse: () => undefined },
      },
      media: { cover: { accepted: "image/webp", maxSize: "5MB" } },
      markdown: {
        media: {
          accepted: "image/png",
          maxSize: "1MB",
          parse: () => undefined,
        },
      },
      cloud: {
        searchableBy: ["title"],
        sortableBy: ["title"],
        media: { saveFileAs: "posts/{field}/{name}-{hash}" },
      },
    });

    // A dev server's site URL, which initQino accepts, must parse too.
    const local = initQino({
      contentFolder: "content",
      mediaFolder: "public",
      siteUrl: "http://localhost:3000",
      cloud,
    });

    for (const params of [
      setup(),
      { context: qino[QinoConfigMarker], collections: [authors, posts] },
      { context: local[QinoConfigMarker] },
    ]) {
      const json = JSON.parse(createConfigFile(params));
      expect(configV1Schema.parse(json)).toEqual(json);
    }
  });
});
