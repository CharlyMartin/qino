import { initQino } from "@qino/cms";

export default initQino({
  contentFolder: "src/content",
  mediaFolder: "public",
  // The production origin that page Markdown and llms.txt links use, and that
  // the cloud UI shows. A placeholder, since the example isn't deployed.
  siteUrl: "https://example.com",
  // Writes public/llms.txt, llms-full.txt and index.md from src/content/llms.md.
  cli: { build: { llmsTxt: true } },
  cloud: {
    publish: {
      mode: "open_pull_request",
      reviewBeforePublish: { bypassIfAdmin: true },
    },
  },
});
