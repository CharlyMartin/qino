import { describe, expect, test } from "vitest";
import { ZodError } from "zod";

import { parseConfigFile } from "./parse-config-file";

const media = { saveFileAs: "{id}/{name}-{hash}" };
const base = {
  body: null,
  schema: { type: "object" },
  relations: [],
  media: {},
};

function setup() {
  return {
    version: 1,
    config: { contentFolder: "src/content", mediaFolder: "public" },
    cloud: {
      publish: {
        mode: "commit_to_default_branch",
        reviewBeforePublish: { bypassIfAdmin: false },
      },
    },
    collections: {
      posts: {
        ...base,
        directory: "posts",
        displayAs: "Blog posts",
        displayEntryAs: "{title}",
        extension: ".md",
        body: { format: "markdown" },
        media: {
          image: { accepted: "image/webp", maxSize: 5242880 },
          markdown: [{ accepted: "image/png", maxSize: 1048576 }],
        },
        relations: [
          {
            path: "author",
            target: { kind: "collection", id: "authors" },
            cardinality: "one",
          },
        ],
        cloud: {
          searchableBy: ["title"],
          sortableBy: [],
          hiddenFields: ["notes"],
          saveEntryAs: "{title}",
          media: { saveFileAs: "posts/{field}/{name}-{hash}" },
        },
      },
    },
    items: {
      "pages/home.json": {
        ...base,
        file: "pages/home.json",
        displayAs: "Home page",
        extension: ".json",
        cloud: { hiddenFields: [], media },
      },
    },
    trees: {
      docs: {
        ...base,
        directory: "docs",
        displayAs: "docs",
        displayEntryAs: "{title}",
        extension: ".mdx",
        titleField: "title",
        orderFileName: "_order.json",
        cloud: { searchableBy: [], hiddenFields: [], media },
      },
    },
  };
}

/** The path and message of each issue `parseConfigFile` refuses `json` with. */
function getIssues(json: unknown) {
  try {
    parseConfigFile(json);
    return [];
  } catch (error) {
    if (!(error instanceof ZodError)) throw error;
    return error.issues.map(({ path, message }) => ({ path, message }));
  }
}

describe("parseConfigFile", () => {
  test("parses a version 1 config file", () => {
    const json = setup();
    expect(parseConfigFile(json)).toEqual(json);
  });

  test("parses config files without displayAs or displayEntryAs", () => {
    const json = setup();
    const {
      displayAs: _,
      displayEntryAs: __,
      ...posts
    } = json.collections.posts;
    const parsed = parseConfigFile({ ...json, collections: { posts } });
    expect(parsed.collections.posts).not.toHaveProperty("displayAs");
    expect(parsed.collections.posts).not.toHaveProperty("displayEntryAs");
  });

  test("parses review turned off", () => {
    const json = setup();
    json.cloud.publish.reviewBeforePublish = false as never;
    expect(parseConfigFile(json).cloud?.publish.reviewBeforePublish).toBe(
      false,
    );
  });

  test("keeps customFormat on relations and media rules", () => {
    const json = setup();
    const { posts } = json.collections;
    Object.assign(posts.relations[0] ?? {}, { customFormat: true });
    Object.assign(posts.media.image, { customFormat: true });
    Object.assign(posts.media.markdown[0] ?? {}, { customFormat: true });

    const parsed = parseConfigFile(json).collections.posts;
    expect(parsed?.relations[0]?.customFormat).toBe(true);
    expect(parsed?.media.image?.customFormat).toBe(true);
    expect(parsed?.media.markdown?.[0]?.customFormat).toBe(true);
  });

  test("keeps the site URL", () => {
    const json = setup();
    Object.assign(json.config, { siteUrl: "https://example.com" });

    expect(parseConfigFile(json).config.siteUrl).toBe("https://example.com");
  });

  test("keeps a localhost site URL, which initQino accepts", () => {
    const json = setup();
    Object.assign(json.config, { siteUrl: "http://localhost:3000" });

    expect(parseConfigFile(json).config.siteUrl).toBe("http://localhost:3000");
  });

  test.each([
    ["isn't a URL", "not a url"],
    ["is empty", ""],
    ["isn't http(s)", "javascript:alert(1)"],
    ["has a path", "https://example.com/blog"],
    ["has credentials", "https://qino.works@evil.example"],
  ])("rejects a site URL that %s", (_, siteUrl) => {
    const json = setup();
    Object.assign(json.config, { siteUrl });

    expect(() => parseConfigFile(json)).toThrow(ZodError);
  });

  test("keeps page paths", () => {
    const json = setup();
    const withPages = {
      ...json,
      collections: {
        posts: { ...json.collections.posts, pages: { entry: "/blog/{slug}" } },
      },
      items: {
        "pages/home.json": { ...json.items["pages/home.json"], page: "/" },
      },
      trees: {
        docs: { ...json.trees.docs, pages: { entry: "/docs/{slug}/" } },
      },
    };

    const parsed = parseConfigFile(withPages);
    expect(parsed.collections.posts?.pages?.entry).toBe("/blog/{slug}");
    expect(parsed.trees.docs?.pages?.entry).toBe("/docs/{slug}/");
    expect(parsed.items["pages/home.json"]?.page).toBe("/");
  });

  test("rejects a malformed entry page path, with qino build's message", () => {
    const json = setup();
    const withPages = {
      ...json,
      collections: {
        posts: { ...json.collections.posts, pages: { entry: "blog/{slug}" } },
      },
      trees: { docs: { ...json.trees.docs, pages: { entry: "/docs" } } },
    };

    expect(getIssues(withPages)).toEqual([
      {
        path: ["collections", "posts", "pages", "entry"],
        message: 'pages.entry "blog/{slug}" must start with "/".',
      },
      {
        path: ["trees", "docs", "pages", "entry"],
        message: 'pages.entry "/docs" must contain {slug} once.',
      },
    ]);
  });

  test.each([
    ["/about/{slug}", 'page "/about/{slug}" takes no token.'],
    ["about", 'page "about" must start with "/".'],
  ])(
    "rejects the item page path %j, with qino build's message",
    (page, message) => {
      const json = setup();
      const withPage = {
        ...json,
        items: {
          "pages/home.json": { ...json.items["pages/home.json"], page },
        },
      };

      expect(getIssues(withPage)).toEqual([
        { path: ["items", "pages/home.json", "page"], message },
      ]);
    },
  );

  test("rejects review turned on without its settings", () => {
    const json = setup();
    json.cloud.publish.reviewBeforePublish = true as never;
    expect(() => parseConfigFile(json)).toThrow(ZodError);
  });

  test("strips unknown keys, so added optional fields don't fail", () => {
    const json = { ...setup(), ui: { theme: "dark" } };
    expect(parseConfigFile(json)).not.toHaveProperty("ui");
  });

  test("fails on an unsupported version", () => {
    expect(() => parseConfigFile({ ...setup(), version: 2 })).toThrow(
      "Unsupported config.json version",
    );
  });

  test("rejects a media field accepting several types", () => {
    const json = setup();
    json.collections.posts.media.image = {
      accepted: ["image/webp"],
      maxSize: 1024,
    } as never;
    expect(() => parseConfigFile(json)).toThrow(ZodError);
  });

  test("rejects a markdown rule accepting several types", () => {
    const json = setup();
    json.collections.posts.media.markdown = [
      { accepted: ["image/png", "image/jpeg"], maxSize: 1024 },
    ] as never;
    expect(() => parseConfigFile(json)).toThrow(ZodError);
  });

  test("fails on a missing or invalid field", () => {
    const { trees: _, ...withoutTrees } = setup();
    expect(() => parseConfigFile(withoutTrees)).toThrow(ZodError);

    const json = setup();
    json.cloud.publish.mode = "push";
    expect(() => parseConfigFile(json)).toThrow(ZodError);
  });
});
