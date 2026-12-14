import { defineConfig } from "astro/config";
import { settingsFromEnv } from "./tools/build-settings.ts";
const { outputKey } = settingsFromEnv();
export default defineConfig({
  output: "static",
  base: process.env.COURSE_BASE || "/",
  outDir: "./dist/" + outputKey,
  publicDir: "./generated/empty-public",
  devToolbar: { enabled: false },
  server: { host: "127.0.0.1" },
});
