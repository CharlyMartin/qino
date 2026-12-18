import { createServerFn } from "@tanstack/react-start";
import { staticFunctionMiddleware } from "@tanstack/start-static-server-functions";

import { postCollection } from "../../qino/posts";

// Every post's slug, so a post route finds an unknown one before calling
// `getPost`, whose build-time cache only holds the posts that exist.
export const getPostSlugs = createServerFn({ method: "GET" })
  .middleware([staticFunctionMiddleware])
  .handler(() => postCollection.getAllSlugs());
