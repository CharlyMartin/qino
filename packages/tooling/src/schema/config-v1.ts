import { z } from "zod";

import { cloudConfigSchema } from "./cloud-config";
import { collectionSchema } from "./collection";
import { itemSchema } from "./item";
import { treeSchema } from "./tree";

/**
 * `config.json` version 1. Published versions never change in a breaking
 * way: a breaking change adds a new version instead. Unknown keys are
 * stripped, so an optional field added later doesn't fail older parsers.
 */
export const configV1Schema = z.object({
  version: z.literal(1),
  config: z.object({
    contentFolder: z.string(),
    mediaFolder: z.string(),
    // The origin `initQino` normalizes, as `qino build` writes it: no path,
    // query, hash or credentials.
    siteUrl: z
      .url({ protocol: /^https?$/ })
      // Zod runs refinements even after the URL check fails: guard the parse.
      .refine(
        (url) => URL.canParse(url) && new URL(url).origin == url,
        "Must be an origin.",
      )
      .optional(),
  }),
  cloud: cloudConfigSchema,
  collections: z.record(z.string(), collectionSchema),
  items: z.record(z.string(), itemSchema),
  trees: z.record(z.string(), treeSchema),
});
