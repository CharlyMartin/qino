---
"@qino/cms": minor
"@qino/tooling": minor
---

Adds each primitive's page path to `config.json`, so the cloud UI can link to the site's pages from a body. A collection or a tree with `pages` gets `"pages": { "entry": "/blog/{slug}" }`, and an item with `page` gets `"page": "/about"`, from either of its forms. `@qino/tooling`'s `parseConfigFile` reads both, and refuses a malformed one with the message `qino build` gives.

If your project sets `cloud` and declares `pages` or `page`, run `qino build` and commit `qino/_generated/config.json`. Until you do, `qino check` reports it as out of date.
