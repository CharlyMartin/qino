---
"@qino/cms": patch
---

Fixes Next.js 16.5 apps loading two copies of `sharp`, which logged a warning about duplicate libvips classes on macOS. `sharp` is now 0.35.6, the version Next.js 16.5 installs. On Next.js 16.4, run `pnpm dedupe` if your lockfile ends up with two versions
