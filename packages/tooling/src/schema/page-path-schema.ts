import { z } from "zod";

import {
  type DescribePagePathErrorOptions,
  describePagePathError,
} from "../pages/describe-page-path-error";

/** A page path, refused with the message `qino build` gives. */
export function pagePathSchema(options: DescribePagePathErrorOptions) {
  return z.string().superRefine((path, ctx) => {
    const message = describePagePathError(path, options);
    if (message) ctx.addIssue({ code: "custom", message });
  });
}
