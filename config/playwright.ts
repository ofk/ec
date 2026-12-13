import { defineConfig } from "@playwright/test";
const baseURL = "http://127.0.0.1:4387";
export default defineConfig({
  testDir: "../tests/browser",
  timeout: 25000,
  workers: 2,
  reporter: "list",
  use: { baseURL, trace: "retain-on-failure" },
  webServer: {
    command: "pnpm exec astro preview --ignore-lock --host 127.0.0.1 --port 4387",
    cwd: process.cwd(),
    url: baseURL,
    reuseExistingServer: false,
  },
});
