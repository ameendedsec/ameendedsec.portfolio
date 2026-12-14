import { defineConfig } from "@playwright/test";

const baseURL = "http://127.0.0.1:8786";

export default defineConfig({
  testDir: "tests",
  use: {
    baseURL,
    contextOptions: { reducedMotion: "reduce" },
    launchOptions: { executablePath: process.env.CHROMIUM_PATH },
  },
  webServer: {
    command: "python3 -m http.server 8786 --bind 127.0.0.1 --directory dist",
    url: baseURL,
  },
});
