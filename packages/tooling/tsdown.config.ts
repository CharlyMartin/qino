import { defineConfig } from "tsdown";

export default defineConfig({
  // A new entry is a subpath: add it to `exports` and `publishConfig.exports`
  // in package.json, and, for an index.ts barrel, to biome.json's barrel files.
  entry: {
    index: "src/index.ts",
    frontmatter: "src/frontmatter/parse-frontmatter.ts",
    relations: "src/relations/index.ts",
    media: "src/media/index.ts",
    markdown: "src/markdown/index.ts",
    pages: "src/pages/index.ts",
  },
  format: ["esm"],
  dts: true,
  clean: true,
  target: "node22",
});
