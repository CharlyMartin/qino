import { z } from "zod";

import { pagesSchema } from "./pages";
import { primitiveBaseSchema } from "./primitive-base";
import { primitiveMediaSchema } from "./primitive-media";

export const treeSchema = primitiveBaseSchema.extend({
  directory: z.string(),
  titleField: z.string(),
  displayAs: z.string().optional(),
  displayEntryAs: z.string().optional(),
  pages: pagesSchema.optional(),
  orderFileName: z.string(),
  cloud: z.object({
    searchableBy: z.array(z.string()),
    hiddenFields: z.array(z.string()),
    saveEntryAs: z.string().optional(),
    media: primitiveMediaSchema,
  }),
});
