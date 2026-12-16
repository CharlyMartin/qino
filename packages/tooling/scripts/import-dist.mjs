// Imports every entry point in `publishConfig.exports`, a new subpath
// included, so `check-dist` fails on one that doesn't load.
import { readFileSync } from "node:fs";

const packageJsonUrl = new URL("../package.json", import.meta.url);
const { publishConfig } = JSON.parse(readFileSync(packageJsonUrl, "utf8"));

for (const entry of Object.values(publishConfig.exports)) {
  await import(new URL(`../${entry.import}`, import.meta.url));
}
