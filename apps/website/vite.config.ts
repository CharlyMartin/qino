import { existsSync } from "node:fs";
import { cp } from "node:fs/promises";
import { join } from "node:path";

import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { nitro } from "nitro/vite";
import { defineConfig } from "vite";

import { notFoundPages } from "./src/lib/not-found-pages.ts";
import { site } from "./src/lib/site.ts";
import { vercelMarkdownRoutes } from "./src/lib/vercel-markdown-routes.ts";
import { loadMarkdownPrerenderPages } from "./src/server/load-markdown-prerender-pages.ts";

const notFoundRoutes = notFoundPages.map((page) => `${page}.html`);

export default defineConfig(async ({ command, mode }) => ({
  server: { port: 3000 },
  resolve: { tsconfigPaths: true },
  ssr: { noExternal: ["@qino/cms"] },
  plugins: [
    tailwindcss(),
    tanstackStart({
      pages: [
        // Every page's Markdown, which no link may reach: nothing serves a
        // Markdown URL the build didn't write (ADR 0003). Read where qino
        // finds `content/`, in the working directory: knip loads this config
        // as a build from the repo root, which has none.
        ...(command == "build" && existsSync("content")
          ? await loadMarkdownPrerenderPages()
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
        // The not-found pages, written to `404.html` files the Worker serves.
        // Start's prerenderer throws on a 404, so Nitro's writes them.
        prerender: { routes: notFoundRoutes },
        modules: [
          (nitro) => {
            // A not-found page answers 404 by design: keep it rather than fail.
            nitro.hooks.hook("prerender:generate", (route) => {
              if (
                notFoundRoutes.includes(route.route) &&
                route.error?.status == 404
              )
                route.error = undefined;
            });
          },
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
