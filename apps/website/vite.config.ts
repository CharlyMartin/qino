import { cp } from "node:fs/promises";
import { join } from "node:path";

import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { nitro } from "nitro/vite";
import { defineConfig } from "vite";

import { site } from "./src/lib/site.ts";
import { vercelMarkdownRoutes } from "./src/lib/vercel-markdown-routes.ts";

export default defineConfig(async ({ command, mode }) => ({
  server: { port: 3000 },
  resolve: { tsconfigPaths: true },
  ssr: { noExternal: ["@qino/cms"] },
  plugins: [
    tailwindcss(),
    tanstackStart({
      pages: [
        // Rendered per request so `?repo=` personalises the HTML; listed here for the sitemap.
        { path: "/contentlayer-exit", prerender: { enabled: false } },
        // Every page's Markdown, which no link may reach: nothing serves a
        // Markdown URL the build didn't write (ADR 0003). qino reads `content/`
        // from the working directory, which is this folder in a build; knip
        // loads this config as a build from the repo root.
        ...(command == "build" && process.cwd() == import.meta.dirname
          ? await readMarkdownPages()
          : []),
      ],
      prerender: {
        enabled: true,
        crawlLinks: true,
        failOnError: true,
        // Skip duplicates of other pages: trailing slashes ("/blog/") and crawled
        // anchors ("/docs/guide/cli#media"), which would also race to write the
        // same file. Pages reach the sitemap before this filter runs, so exclude
        // skipped ones there too.
        filter: (page) => {
          const keep =
            page.path == "/" ||
            (!page.path.endsWith("/") && !page.path.includes("#"));
          if (!keep) page.sitemap = { exclude: true };
          return keep;
        },
        // Markdown URLs that links reach are crawled too; they're not pages.
        onSuccess: ({ page }) =>
          page.path.endsWith(".md")
            ? { sitemap: { exclude: true } }
            : undefined,
      },
      sitemap: { enabled: true, host: site.url },
    }),
    mode != "test" &&
      nitro({
        compatibilityDate: "2026-09-20",
        // Prerender on Node, whatever host builds the site (ADR 0003). Workers
        // Builds sets WORKERS_CI, which outside Turbo's strict env would pick
        // Nitro's Cloudflare preset, and that prerenders in workerd, where
        // qino can't read content.
        preset: process.env.VERCEL ? "vercel" : "node-server",
        // Nitro places them ahead of Vercel's filesystem handler.
        vercel: { config: { version: 3, routes: vercelMarkdownRoutes } },
        modules: [
          (nitro) => {
            // qino needs the content files in the deployed server's working directory.
            nitro.hooks.hook("compiled", () =>
              cp(
                join(nitro.options.rootDir, "content"),
                join(nitro.options.output.serverDir, "content"),
                { recursive: true },
              ),
            );
          },
        ],
      }),
    viteReact(),
  ],
}));

async function readMarkdownPages() {
  // jiti, as `qino build` does: Node can't load `@qino/cms`, which resolves
  // to its TypeScript source in this workspace.
  const { createJiti } = await import("jiti");
  const { getMarkdownPaths } = await createJiti(import.meta.url).import<
    typeof import("./src/server/get-markdown-paths.ts")
  >("./src/server/get-markdown-paths.ts");
  return (await getMarkdownPaths()).map((path) => ({
    path,
    sitemap: { exclude: true },
  }));
}
