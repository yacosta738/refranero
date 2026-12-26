import { defineConfig } from "astro/config";

export default defineConfig({
  devToolbar: {
    enabled: false,
  },
  site: process.env.PUBLIC_SITE_URL || undefined,
  output: "static",
});