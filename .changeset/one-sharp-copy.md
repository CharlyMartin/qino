---
"@qino/cms": patch
---

Updates `sharp` to 0.35.6, the version Next.js 16.5 installs, so a Next.js app loads one copy of it instead of two. On macOS, the second copy logged a warning about duplicate libvips classes
