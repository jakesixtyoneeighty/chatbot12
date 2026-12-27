import type { Page } from "@playwright/test";
import { DEFAULT_CHAT_MODEL } from "../../lib/ai/models";
import { expect, test } from "../fixtures";

async function rejectNextSend(page: Page) {
  await page.route(
    "**/api/chat",
    (route) =>
      route.fulfill({
        json: { code: "rate_limit:chat" },
        status: 429,
      }),
    { times: 1 }
  );
}

async function editFirst(page: Page) {
  const first = page.getByTestId("message-user").first();
  await first.hover();
  await first.getByTestId("message-edit-button").click();
}

test("a rejected first prompt can be retried from the empty chat", async ({
  page,
  chatPage,
}) => {
  await chatPage.goto();
  await rejectNextSend(page);
  const sent = page.waitForRequest("**/api/chat");
  await chatPage.clickSuggestedAction();
  const prompt = (await sent).postDataJSON().message.parts[0].text;
  await expect(chatPage.getInput()).toHaveValue(prompt, { timeout: 7000 });
  await expect(page.getByTestId("message-user")).toHaveCount(0);
  await chatPage.sendMessage();
  await expect(page.getByTestId("message-assistant")).toContainText(
    /mock response|How can I help/,
    { timeout: 20_000 }
  );
  await expect(chatPage.getStopButton()).toBeHidden();
  await expect(page.getByTestId("message-user")).toHaveCount(1);
});

test("a rate-limited send stays in the composer and retries once", async ({
  page,
  chatPage,
}) => {
  await chatPage.goto();
  await chatPage.sendUserMessage("Hello");
  await expect(page.getByTestId("message-assistant")).toContainText(
    "How can I help",
    { timeout: 20_000 }
  );
  await expect(chatPage.getStopButton()).toBeHidden();
  await rejectNextSend(page);
  await chatPage.sendUserMessage("Try this again");
  await expect(page.getByText(/hourly/i).first()).toBeVisible({
    timeout: 7000,
  });
  await expect(chatPage.getInput()).toHaveValue("Try this again", {
    timeout: 5000,
  });
  await expect(page.getByTestId("message-user")).toHaveCount(1);
  await chatPage.sendMessage();
  await expect(page.getByTestId("message-assistant")).toHaveCount(2, {
    timeout: 10_000,
  });
  await expect(chatPage.getStopButton()).toBeHidden();
  await page.reload();
  await expect(page.getByTestId("message-user")).toContainText([
    "Hello",
    "Try this again",
  ]);
});

test("rejected Remix preserves the original thread and retry replaces only the edited branch", async ({
  page,
  chatPage,
}) => {
  await chatPage.goto();
  await chatPage.sendUserMessage("Hello");
  await expect(page.getByTestId("message-assistant")).toContainText(
    "How can I help",
    { timeout: 20_000 }
  );
  await expect(chatPage.getStopButton()).toBeHidden();
  await chatPage.sendUserMessage("Follow up");
  await expect(page.getByTestId("message-assistant")).toHaveCount(2);
  await expect(chatPage.getStopButton()).toBeHidden();
  const id = new URL(page.url()).pathname.split("/").at(-1);
  const read = async () =>
    (await (await page.request.get(`/api/messages?chatId=${id}`)).json())
      .messages;
  const original = await read();
  await editFirst(page);
  await rejectNextSend(page);
  await chatPage.sendUserMessage("New beginning");
  await expect(page.getByText(/hourly/i).first()).toBeVisible({
    timeout: 7000,
  });
  expect(await read()).toEqual(original);
  await expect(chatPage.getInput()).toHaveValue("New beginning");
  await expect(page.getByTestId("message-user")).toHaveCount(2);
  await chatPage.sendMessage();
  await expect(page.getByTestId("message-user")).toHaveCount(1);
  await expect(page.getByTestId("message-assistant")).toHaveCount(1);
  await expect(chatPage.getStopButton()).toBeHidden();
  const saved = await read();
  expect(saved).toHaveLength(2);
  expect(saved[0]).toMatchObject({
    id: original[0].id,
    parts: [{ text: "New beginning", type: "text" }],
  });
});

test("a long conversation survives missing and non-user Remix targets", async ({
  page,
}) => {
  const id = crypto.randomUUID();
  const send = (text: string, editId?: string) =>
    page.request.post("/api/chat", {
      data: {
        edit: Boolean(editId),
        id,
        message: {
          id: editId ?? crypto.randomUUID(),
          parts: [{ text, type: "text" }],
          role: "user",
        },
        selectedChatModel: DEFAULT_CHAT_MODEL,
        selectedVisibilityType: "private",
      },
    });

  for (let turn = 1; turn <= 12; turn += 1) {
    // biome-ignore lint/performance/noAwaitInLoops: Each prompt builds on the previous saved reply.
    const response = await send(`Turn ${turn}`);
    expect(response.status()).toBe(200);
  }

  const read = async () =>
    (await (await page.request.get(`/api/messages?chatId=${id}`)).json())
      .messages;
  const original = await read();
  expect(original).toHaveLength(24);
  expect(original[1].role).toBe("assistant");
  for (const target of [crypto.randomUUID(), original[1].id]) {
    // biome-ignore lint/performance/noAwaitInLoops: Exercise each rejected edit in sequence.
    const response = await send("Invalid edit", target);
    expect(response.status()).toBe(404);
  }
  expect(await read()).toEqual(original);
});
