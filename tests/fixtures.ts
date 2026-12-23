import {
  type BrowserContext,
  expect as baseExpect,
  test as baseTest,
} from "@playwright/test";
import { generateRandomTestUser } from "./helpers";
import { ChatPage } from "./pages/chat";

type Fixtures = {
  chatPage: ChatPage;
};

type WorkerFixtures = {
  accountState: Awaited<ReturnType<BrowserContext["storageState"]>>;
};

export const test = baseTest.extend<Fixtures, WorkerFixtures>({
  accountState: [
    async ({ browser }, use, workerInfo) => {
      const page = await browser.newPage({
        baseURL: workerInfo.project.use.baseURL,
      });
      const { email, password } = generateRandomTestUser();
      let state: WorkerFixtures["accountState"];
      try {
        await page.goto("/register");
        await page.getByLabel("Email").fill(email);
        await page.getByLabel("Password").fill(password);
        await page.getByRole("button", { name: "Claim pass" }).click();
        await baseExpect(page).toHaveURL("/");
        state = await page.context().storageState();
      } finally {
        await page.close();
      }
      await use(state);
    },
    { scope: "worker" },
  ],
  chatPage: async ({ page }, use) => {
    const chatPage = new ChatPage(page);
    await use(chatPage);
  },
  storageState: async ({ accountState }, use) => {
    await use(accountState);
  },
});

export const expect = baseExpect;
