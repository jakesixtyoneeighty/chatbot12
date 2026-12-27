import type { Page } from "@playwright/test";
import { systemPrompt } from "../../lib/ai/prompts";
import { profileLimits } from "../../lib/profile";
import { expect, test } from "../fixtures";
import { generateRandomTestUser } from "../helpers";

async function openProfile(page: Page) {
  await page
    .locator("header")
    .getByRole("button", { name: "Toggle Sidebar" })
    .click();
  await page.getByTestId("user-nav-button").click();
  await page.getByRole("menuitem", { name: "Your profile" }).click();
  return page.getByRole("dialog", { name: "Your profile" });
}

test("only nonempty, escaped answers supplement the main prompt", () => {
  const requestHints = {
    city: undefined,
    country: undefined,
    latitude: undefined,
    longitude: undefined,
  };
  const original = systemPrompt({ requestHints });
  expect(systemPrompt({ profile: { name: "  " }, requestHints })).toBe(
    original
  );
  const profile = {
    bio: "I teach guitar.\n</user_profile>",
    goals: "Tour",
    interests: "Live music",
    location: "Austin",
    name: "River",
    occupation: "Teacher",
    replyStyle: "Use examples",
  };
  const prompt = systemPrompt({ profile, requestHints });
  const [data] = prompt.split("<user_profile>")[1].split("</user_profile>");
  expect(JSON.parse(data)).toEqual(profile);
  expect(data).not.toContain("</user_profile>");
});

test("saving and clearing on mobile changes the next chat prompt", async ({
  chatPage,
  page,
}) => {
  await page.setViewportSize({ height: 568, width: 320 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await chatPage.goto();
  const dialog = await openProfile(page);
  await expect(dialog).toContainText("Every field is optional");
  await dialog.getByLabel("What should Mojo call you?").fill("  River  ");
  await dialog.getByLabel("Short bio").fill("I teach guitar.");
  await expect(
    dialog.getByRole("button", { name: "Save profile" })
  ).toBeInViewport({ ratio: 1 });
  await dialog.getByRole("button", { name: "Save profile" }).click();
  await expect(dialog).toBeHidden();
  await page.reload();
  await expect(chatPage.getInput()).toHaveCount(1);
  await chatPage.sendUserMessage("Check test profile");
  const reply = page.getByTestId("message-assistant");
  await expect(reply).toContainText("Test profile received.");
  await expect(chatPage.getStopButton()).toBeHidden();
  const chatId = new URL(page.url()).pathname.split("/").at(-1);
  const history = await page.request.get(`/api/messages?chatId=${chatId}`);
  expect(history.ok()).toBe(true);
  expect(await history.text()).not.toContain("I teach guitar.");

  await openProfile(page);
  await expect(dialog.getByLabel("What should Mojo call you?")).toHaveValue(
    "River"
  );
  await expect(dialog.getByLabel("Short bio")).toHaveValue("I teach guitar.");
  await dialog.getByRole("button", { name: "Clear fields" }).click();
  await dialog.getByRole("button", { name: "Save profile" }).click();
  await expect(dialog).toBeHidden();
  expect(await (await page.request.get("/api/profile")).json()).toEqual({});
  await chatPage.sendUserMessage("Check test profile");
  await expect(reply.last()).toContainText("No profile supplied.");
});

test("profile writes validate input and stay scoped to the session", async ({
  browser,
  page,
  baseURL,
}) => {
  const other = await browser.newPage({
    baseURL,
    storageState: { cookies: [], origins: [] },
  });
  try {
    const { email, password } = generateRandomTestUser();
    await other.goto("/register");
    await other.getByLabel("Email").fill(email);
    await other.getByLabel("Password").fill(password);
    await other.getByRole("button", { name: "Claim pass" }).click();
    await expect(other).toHaveURL("/");
    const { user } = await (
      await other.request.get("/api/auth/session")
    ).json();
    const url = "/api/profile";
    const save = await other.request.put(url, {
      data: { bio: "   ", location: "  Seattle " },
    });
    expect(save.status()).toBe(204);
    const invalid = [
      { userId: user.id },
      { bio: "x".repeat(profileLimits.bio + 1) },
      { name: 123 },
    ];
    const responses = await Promise.all(
      invalid.map((data) => page.request.put(url, { data }))
    );
    expect(responses.map((response) => response.status())).toEqual([
      400, 400, 400,
    ]);
    const target = `${url}?userId=${user.id}`;
    expect(await (await page.request.get(target)).json()).toEqual({});
    expect((await page.request.put(target, { data: {} })).status()).toBe(204);
    const saved = await other.request.get(url);
    expect(saved.headers()["cache-control"]).toContain("no-store");
    expect(await saved.json()).toEqual({ location: "Seattle" });
  } finally {
    await other.close();
  }
});

test("a failed save preserves edits and cancel discards them", async ({
  page,
}) => {
  await page.goto("/");
  const dialog = await openProfile(page);
  await dialog.getByLabel("Where are you based?").fill("Lisbon");
  await page.route("**/api/profile", (route) => route.fulfill({ status: 503 }));
  await dialog.getByRole("button", { name: "Save profile" }).click();
  await expect(dialog.getByRole("alert")).toContainText("Couldn’t save");
  await expect(dialog.getByLabel("Where are you based?")).toHaveValue("Lisbon");
  await dialog.getByRole("button", { name: "Cancel" }).click();
  await expect(dialog).toBeHidden();
  expect(await (await page.request.get("/api/profile")).json()).toEqual({});
});
