import {
  type Browser,
  type BrowserContext,
  expect as baseExpect,
  test as baseTest,
} from "@playwright/test";
import { generateRandomTestUser } from "./helpers";
import { ChatPage } from "./pages/chat";

type AccountState = Awaited<ReturnType<BrowserContext["storageState"]>>;

async function register(browser: Browser, baseURL?: string) {
  const page = await browser.newPage({
    baseURL,
    storageState: { cookies: [], origins: [] },
  });
  const { email, password } = generateRandomTestUser();
  try {
    await page.goto("/register");
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password").fill(password);
    await page.getByRole("button", { name: "Claim pass" }).click();
    await baseExpect(page).toHaveURL("/");
    return await page.context().storageState();
  } finally {
    await page.close();
  }
}

// Keep each spec's message quota independent even when workers run many files.
const accounts = new Map<string, AccountState>();

export const test = baseTest.extend<{ chatPage: ChatPage }>({
  chatPage: async ({ page }, use) => {
    const chatPage = new ChatPage(page);
    await use(chatPage);
  },
  storageState: async ({ browser, baseURL }, use, testInfo) => {
    let state = accounts.get(testInfo.file);
    if (!state) {
      state = await register(browser, baseURL);
      accounts.set(testInfo.file, state);
    }
    await use(state);
  },
});

export const expect = baseExpect;
