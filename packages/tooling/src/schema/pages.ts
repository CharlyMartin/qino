import { z } from "zod";

import { pagePathSchema } from "./page-path-schema";

/** A collection's or a tree's `pages`: its entry page's path only. */
export const pagesSchema = z.object({
  entry: pagePathSchema({ label: "pages.entry", takesSlug: true }),
});
