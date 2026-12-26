import { expect, test } from "@playwright/test";
import { encode } from "next-auth/jwt";
import { generateRandomTestUser } from "../helpers";

test.describe("Authentication Pages", () => {
  test("login page renders correctly", async ({ page }) => {
    await page.goto("/login");
    await expect(
      page.getByRole("heading", { name: "Back in the house" })
    ).toBeVisible();
    await expect(page.getByLabel("Email")).toBeVisible();
    await expect(page.getByLabel("Password")).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Step inside" })
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Get on the list" })
    ).toBeVisible();
  });

  test("register page renders correctly", async ({ page }) => {
    await page.goto("/register");
    await expect(
      page.getByRole("heading", { name: "Get on the list" })
    ).toBeVisible();
    await expect(page.getByLabel("Email")).toBeVisible();
    await expect(page.getByLabel("Password")).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Claim pass" })
    ).toBeVisible();
    await expect(page.getByRole("link", { name: "Step inside" })).toBeVisible();
  });

  test("can navigate from login to register", async ({ page }) => {
    await page.goto("/login");
    await page.getByRole("link", { name: "Get on the list" }).click();
    await expect(page).toHaveURL("/register");
  });

  test("can navigate from register to login", async ({ page }) => {
    await page.goto("/register");
    await page.getByRole("link", { name: "Step inside" }).click();
    await expect(page).toHaveURL("/login");
  });
});

test.describe("Registered access", () => {
  test("visitors see sign-in without chat controls", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveURL("/login");
    await expect(page.getByLabel("Email")).toBeVisible();
    await expect(page.getByTestId("multimodal-input")).toHaveCount(0);
    await expect(page.getByTestId("suggested-actions")).toHaveCount(0);
    await expect(
      page.getByRole("link", { name: "Walk straight in" })
    ).toHaveCount(0);
  });

  test("guest sign-in is absent and chat APIs require a session", async ({
    request,
  }) => {
    const providers = await request.get("/api/auth/providers");
    expect(await providers.json()).not.toHaveProperty("guest");
    const guest = await request.get("/api/auth/guest", { maxRedirects: 0 });
    expect(guest.status()).toBeGreaterThanOrEqual(400);
    const session = await request.get("/api/auth/session");
    expect(await session.json()).toBeNull();

    const chatId = crypto.randomUUID();
    const responses = await Promise.all([
      request.get("/api/history"),
      request.get(`/api/messages?chatId=${chatId}`),
      request.get("/api/models"),
      request.get("/api/profile"),
      request.put("/api/profile", { data: {} }),
      request.get(`/api/chat/${chatId}/stream`),
      request.post("/api/chat", { data: {} }),
      request.post("/api/files/upload"),
      request.delete("/api/history"),
    ]);
    for (const response of responses) {
      expect(response.status(), response.url()).toBe(401);
    }
  });

  test("existing guest cookies cannot enter or renew a session", async ({
    baseURL,
    context,
    page,
  }) => {
    const secret = process.env.AUTH_SECRET;
    if (!(secret && baseURL)) {
      throw new Error(
        "The test server and Playwright must share AUTH_SECRET and baseURL"
      );
    }
    const name = "authjs.session-token";
    const value = await encode({
      salt: name,
      secret,
      token: {
        email: "guest-1700000000000",
        id: crypto.randomUUID(),
        type: "guest",
      },
    });
    await context.addCookies([{ name, url: baseURL, value }]);
    const history = await context.request.get("/api/history");
    expect(history.status()).toBe(401);
    const home = await context.request.get("/", { maxRedirects: 0 });
    expect(new URL(home.headers().location, baseURL).href).toBe(
      new URL("/login", baseURL).href
    );
    const session = await context.request.get("/api/auth/session");
    expect(await session.json()).toBeNull();
    await page.goto("/");
    await expect(page).toHaveURL("/login");
  });

  test("registration and sign-in resume a chat link, sign-out locks it again", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    const { email, password } = generateRandomTestUser();
    const chatId = crypto.randomUUID();
    const chat = `/chat/${chatId}`;
    await page.goto(chat);
    await expect(page).toHaveURL(`/login?chatId=${chatId}`);
    await page.getByRole("link", { name: "Get on the list" }).click();
    await expect(page).toHaveURL(`/register?chatId=${chatId}`);
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password").fill(password);
    await page.getByRole("button", { name: "Claim pass" }).click();
    await expect(page).toHaveURL(chat);
    await expect(page.getByTestId("multimodal-input")).toBeVisible();

    await page
      .locator("header")
      .getByRole("button", { name: "Toggle Sidebar" })
      .click();
    await expect(page.getByTestId("user-nav-button")).toBeInViewport();

    const otherTab = await page.context().newPage();
    await otherTab.emulateMedia({ reducedMotion: "reduce" });
    await otherTab.goto("/");
    await expect(otherTab.getByTestId("multimodal-input")).toBeVisible();
    await page.bringToFront();
    await page.getByTestId("user-nav-button").click();
    await page.getByTestId("user-nav-item-auth").click();
    await expect(page).toHaveURL("/login");
    await otherTab.bringToFront();
    await expect(otherTab).toHaveURL("/login");
    await expect(otherTab.getByTestId("multimodal-input")).toHaveCount(0);
    await otherTab.close();
    await page.goto(chat);
    await expect(page).toHaveURL(`/login?chatId=${chatId}`);
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password").fill(password);
    await page.getByRole("button", { name: "Step inside" }).click();
    await expect(page).toHaveURL(chat);
    await expect(page.getByTestId("multimodal-input")).toBeVisible();
  });
});
