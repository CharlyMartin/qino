// The not-found pages the build prerenders, as Workers Static Assets serves
// them: `docs/404.html` at `/docs/404`. An unknown path gets the first whose
// folder holds it, so the site's comes last. `wrangler.jsonc`'s
// `run_worker_first` lists the site's, so its own URL answers 404 too; a
// section's is covered by its folder's pattern there.
export const notFoundPages = ["/docs/404", "/blog/404", "/404"];
