import { defineConfig, devices } from "@playwright/test";

/**
 * Read environment variables from file.
 * https://github.com/motdotla/dotenv
 */
import { config } from "dotenv";

config({
  path: ".env.local",
});

/* Use process.env.PORT by default and fallback to port 3000 */
const PORT = process.env.PORT || 3000;

/**
 * Set webServer.url and use.baseURL with the location
 * of the WebServer respecting the correct set port
 */
const baseURL = `http://localhost:${PORT}`;
// Exercise deployment-style Blob authentication against the loopback server.
const testIdentity = `test.${Buffer.from(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + 3600 })).toString("base64url")}.fixture`;
const blobURL = `http://127.0.0.1:${Number(PORT) + 1}`;

/**
 * See https://playwright.dev/docs/test-configuration.
 */
export default defineConfig({
  expect: {
    timeout: 240 * 1000,
  },
  /* Fail the build on CI if you accidentally left test.only in the source code. */
  forbidOnly: !!process.env.CI,
  /* Run tests in files in parallel */
  fullyParallel: true,

  /* Configure projects */
  projects: [
    {
      name: "e2e",
      testMatch: /e2e\/.*.test.ts/,
      use: {
        ...devices["Desktop Chrome"],
      },
    },

    // {
    //   name: 'firefox',
    //   use: { ...devices['Desktop Firefox'] },
    // },

    // {
    //   name: 'webkit',
    //   use: { ...devices['Desktop Safari'] },
    // },

    /* Test against mobile viewports. */
    // {
    //   name: 'Mobile Chrome',
    //   use: { ...devices['Pixel 5'] },
    // },
    // {
    //   name: 'Mobile Safari',
    //   use: { ...devices['iPhone 12'] },
    // },

    /* Test against branded browsers. */
    // {
    //   name: 'Microsoft Edge',
    //   use: { ...devices['Desktop Edge'], channel: 'msedge' },
    // },
    // {
    //   name: 'Google Chrome',
    //   use: { ...devices['Desktop Chrome'], channel: 'chrome' },
    // },
  ],
  /* Reporter to use. See https://playwright.dev/docs/test-reporters */
  reporter: "html",
  /* Retry on CI only */
  retries: 0,
  testDir: "./tests",

  /* Configure global timeout for each test */
  timeout: 240 * 1000, // 120 seconds
  /* Shared settings for all the projects below. See https://playwright.dev/docs/api/class-testoptions. */
  use: {
    /* Base URL to use in actions like `await page.goto('/')`. */
    baseURL,

    /* Collect trace when retrying the failed test. See https://playwright.dev/docs/trace-viewer */
    trace: "retain-on-failure",
  },

  // An existing dev server might still use the real Blob store and Gateway.
  webServer: [
    {
      command: "node tests/blob-server.mjs",
      env: { APP_URL: baseURL, BLOB_URL: blobURL, TEST_IDENTITY: testIdentity },
      reuseExistingServer: false,
      url: `${blobURL}/ping`,
    },
    {
      command: "pnpm dev",
      env: {
        BLOB_READ_WRITE_TOKEN: "",
        BLOB_STORE_ID: "store_testuploads",
        BLOB_WEBHOOK_PUBLIC_KEY: "test-only",
        NEXT_PUBLIC_VERCEL_BLOB_API_URL: blobURL,
        PLAYWRIGHT: "True",
        VERCEL_BLOB_API_URL: blobURL,
        VERCEL_OIDC_TOKEN: testIdentity,
      },
      reuseExistingServer: false,
      timeout: 120 * 1000,
      url: `${baseURL}/ping`,
    },
  ],
  /* Limit workers to prevent browser crashes */
  workers: process.env.CI ? 2 : 2,
});
