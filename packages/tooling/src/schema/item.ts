import { z } from "zod";

import { pagePathSchema } from "./page-path-schema";
import { primitiveBaseSchema } from "./primitive-base";
import { primitiveMediaSchema } from "./primitive-media";

export const itemSchema = primitiveBaseSchema.extend({
  file: z.string(),
  displayAs: z.string().optional(),
  page: pagePathSchema({ label: "page", takesSlug: false }).optional(),
  cloud: z.object({
    hiddenFields: z.array(z.string()),
    media: primitiveMediaSchema,
  }),
});
