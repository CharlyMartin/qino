import { glob } from "node:fs/promises";

import { expect, test } from "vitest";

import { getMarkdownPaths } from "./get-markdown-paths";

// Every page's content file, as the expected list's own source: each `.mdx`
// file is one docs page or post, whose Markdown URL is its path with `.md`.
async function readContentFilePaths(folder: string) {
  const paths = [];
  for await (const file of glob(`**/*.mdx`, { cwd: `content/${folder}` }))
    paths.push(
      `/${folder == "posts" ? "blog" : folder}/${file.replace(/\.mdx$/, ".md")}`,
    );
  return paths;
}

test("lists every docs page's and post's Markdown path, and both index pages'", async () => {
  const expected = [
    "/docs.md",
    "/blog.md",
    ...(await readContentFilePaths("docs")),
    ...(await readContentFilePaths("posts")),
  ];

  const paths = await getMarkdownPaths();

  expect(paths.toSorted()).toEqual(expected.toSorted());
  expect(paths).toContain("/docs/guide.md");
  expect(paths).toContain("/blog/hello-qino.md");
});
