import { notFoundPages } from "../lib/not-found-pages";

/** The not-found page nearest `pathname`: its section's, or the site's. */
export function getNotFoundPage(pathname: string) {
  const page = notFoundPages.find((notFoundPage) =>
    pathname.startsWith(notFoundPage.replace(/404$/, "")),
  );
  return page ?? "/404";
}
