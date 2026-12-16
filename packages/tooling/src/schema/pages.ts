import { z } from "zod";

import { pagePath } from "./page-path";

/** A collection's or a tree's `pages`: its entry page's path only. */
export const pagesSchema = z.object({
  entry: pagePath({ label: "pages.entry", takesSlug: true }),
});
