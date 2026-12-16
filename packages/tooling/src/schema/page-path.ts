import { z } from "zod";

import { describePagePathError } from "../pages/describe-page-path-error";

type PagePathOptions = {
  /** Names the key in messages, as the developer declared it, such as `"pages.entry"`. */
  label: string;
  /** Whether the path takes `{slug}`, once. */
  takesSlug: boolean;
};

/** A page path, refused with the message `qino build` gives. */
export function pagePath(options: PagePathOptions) {
  return z.string().superRefine((path, ctx) => {
    const message = describePagePathError(path, options);
    if (message) ctx.addIssue({ code: "custom", message });
  });
}
