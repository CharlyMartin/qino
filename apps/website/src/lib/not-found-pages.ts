// The not-found pages the build prerenders, as Workers Static Assets serves
// them: `docs/404.html` at `/docs/404`. An unknown path gets the first whose
// folder holds it (ADR 0003).
export const notFoundPages = ["/docs/404", "/blog/404", "/404"];
