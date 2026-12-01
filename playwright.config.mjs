import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./test/browser",
  workers: 1,
  use: {
    browserName: "chromium",
    launchOptions: process.env.CLINIC_TEST_CHROMIUM ? { executablePath: process.env.CLINIC_TEST_CHROMIUM } : {},
  },
});
