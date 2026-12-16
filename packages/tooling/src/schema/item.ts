import { z } from "zod";

import { pagePath } from "./page-path";
import { primitiveBaseSchema } from "./primitive-base";
import { primitiveMediaSchema } from "./primitive-media";

export const itemSchema = primitiveBaseSchema.extend({
  file: z.string(),
  displayAs: z.string().optional(),
  page: pagePath({ label: "page", takesSlug: false }).optional(),
  cloud: z.object({
    hiddenFields: z.array(z.string()),
    media: primitiveMediaSchema,
  }),
});
