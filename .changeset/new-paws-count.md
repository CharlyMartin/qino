---
"@qino/cms": minor
"@qino/tooling": minor
---

Adds the site URL to `config.json` as `config.siteUrl` when `initQino` sets `siteUrl`, so the cloud UI can show editors where the site lives. Without `siteUrl`, the key is left out. `configFileSchema` and `ConfigFile` accept it, and reject a value that isn't an http(s) origin, such as one with a path or credentials.

Projects with `cloud` and `siteUrl` get a new `config.json`: run `qino build` after upgrading, or `qino check` reports it out of date.
