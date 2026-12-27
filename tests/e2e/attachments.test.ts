import { expect, test } from "../fixtures";
import { generateRandomTestUser } from "../helpers";

const png = {
  buffer: Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/l2QAAAAASUVORK5CYII=",
    "base64"
  ),
  mimeType: "image/png",
  name: "screenshot.png",
};
const pdf = {
  buffer: Buffer.from("%PDF-1.7\n%%EOF"),
  mimeType: "application/pdf",
  name: "notes.pdf",
};
const clip = {
  buffer: Buffer.alloc(5 * 1024 * 1024),
  mimeType: "video/mp4",
  name: "intro.mp4",
};

test.beforeEach(async ({ page, chatPage }) => {
  await page.route("**/api/files/*/*", async (route) => {
    const response = await route.fetch({ maxRedirects: 0 });
    expect(response.status()).toBe(307);
    const url = new URL(response.headers().location);
    expect(url.host).toBe("testuploads.private.blob.vercel-storage.com");
    expect(url.searchParams.has("vercel-blob-signature")).toBe(true);
    await route.fulfill({ body: png.buffer, contentType: "image/png" });
  });
  await chatPage.goto();
  await expect(page.getByTestId("attachments-button")).toBeEnabled({
    timeout: 15_000,
  });
});

test("an image without a caption reaches the model and survives reload", async ({
  page,
  chatPage,
}) => {
  const chooser = page.waitForEvent("filechooser");
  await page.getByTestId("attachments-button").click();
  await (await chooser).setFiles(png);
  await expect(
    page.getByRole("button", { name: "Remove screenshot.png" })
  ).toBeVisible({ timeout: 15_000 });
  await expect(page.getByAltText("screenshot.png")).toHaveJSProperty(
    "naturalWidth",
    1,
    { timeout: 10_000 }
  );
  const sent = page.waitForRequest("**/api/chat");
  await chatPage.sendMessage();
  const { message, id } = (await sent).postDataJSON();
  expect(message.parts).toEqual([
    {
      filename: png.name,
      mediaType: png.mimeType,
      type: "file",
      url: expect.stringContaining(`/api/files/${id}/`),
    },
  ]);
  await expect(page.getByTestId("message-assistant")).toContainText(
    "Received image/png screenshot.png",
    { timeout: 20_000 }
  );
  await expect(chatPage.getStopButton()).toBeHidden();
  await page.reload();
  const link = page.getByRole("link", {
    name: "Open screenshot.png in a new tab",
  });
  await expect(link).toHaveAttribute("href", message.parts[0].url);
  await expect(link.locator("img")).toHaveJSProperty("naturalWidth", 1, {
    timeout: 10_000,
  });
  await page.getByTestId("message-user").hover();
  await page.getByTestId("message-edit-button").click({ timeout: 6000 });
  await expect(
    page.getByRole("button", { name: "Remove screenshot.png" })
  ).toBeVisible({ timeout: 5000 });
  await chatPage.sendUserMessage("New caption");
  await expect(page.getByTestId("message-user")).toContainText("New caption", {
    timeout: 10_000,
  });
  await expect(page.getByTestId("message-assistant")).toContainText(
    "Received image/png screenshot.png",
    { timeout: 15_000 }
  );
});

test("video requires a compatible model at upload and send", async ({
  page,
  chatPage,
}) => {
  const input = page.getByLabel("Add attachments");
  await expect(input).not.toHaveAttribute("accept", /video/);
  await input.setInputFiles(clip);
  await expect(
    page.getByText("Choose a video-ready model", { exact: false })
  ).toBeVisible({ timeout: 5000 });
  await chatPage.selectModel("Gemini 4 Neon");
  await expect(input).toHaveAttribute("accept", /video\/mp4/);
  await input.setInputFiles([clip, pdf]);
  await expect(
    page.getByRole("button", { name: "Remove intro.mp4" })
  ).toBeVisible({ timeout: 20_000 });
  await chatPage.selectModel("GPT-6.3 Astra");
  await expect(chatPage.getSendButton()).toBeDisabled();
  await expect(
    page.getByText("Remove intro.mp4 or choose", { exact: false })
  ).toBeVisible();
  await chatPage.selectModel("Gemini 4 Carbon");
  await chatPage.sendUserMessage("Check these files");
  await expect(page.getByTestId("message-assistant")).toContainText(
    "Received video/mp4 intro.mp4, Received application/pdf notes.pdf",
    { timeout: 20_000 }
  );
  await expect(chatPage.getStopButton()).toBeHidden();
  await chatPage.selectModel("GPT-6.3 Astra");
  await chatPage.sendUserMessage("Hello");
  await expect(page.getByTestId("message-assistant").last()).toContainText(
    "How can I help",
    { timeout: 15_000 }
  );
});

test("pasting and dropping use one queue, support retry and allow removal on mobile", async ({
  page,
  chatPage,
}) => {
  await page.setViewportSize({ height: 700, width: 375 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.route(
    "**/api/files/upload",
    (route) => route.fulfill({ status: 503 }),
    { times: 1 }
  );
  const input = page.getByLabel("Add attachments");
  await input.setInputFiles(pdf);
  await expect(
    page.getByText("Couldn’t upload notes.pdf", { exact: false })
  ).toBeVisible({ timeout: 5000 });
  await input.setInputFiles(pdf);
  await expect(
    page.getByRole("button", { name: "Remove notes.pdf" })
  ).toBeVisible({ timeout: 10_000 });
  await chatPage.getInput().evaluate((element, base64) => {
    const data = new DataTransfer();
    data.items.add(
      new File(
        [Uint8Array.from(atob(base64), (c) => c.charCodeAt(0))],
        "paste.png",
        { type: "image/png" }
      )
    );
    element.dispatchEvent(
      new ClipboardEvent("paste", {
        bubbles: true,
        cancelable: true,
        clipboardData: data,
      })
    );
  }, png.buffer.toString("base64"));
  await expect(
    page.getByRole("button", { name: "Remove paste.png" })
  ).toBeVisible({ timeout: 10_000 });
  await expect(page.getByTestId("input-attachment-preview")).toHaveCount(2);
  await page.getByRole("button", { name: "Remove notes.pdf" }).click();
  await chatPage.getInput().evaluate((element) => {
    const data = new DataTransfer();
    data.items.add(
      new File(["%PDF-1.7\n%%EOF"], "dropped.pdf", { type: "application/pdf" })
    );
    element.dispatchEvent(
      new DragEvent("drop", {
        bubbles: true,
        cancelable: true,
        dataTransfer: data,
      })
    );
  });
  await expect(
    page.getByRole("button", { name: "Remove dropped.pdf" })
  ).toBeVisible({ timeout: 10_000 });
  await expect(page.getByTestId("input-attachment-preview")).toHaveCount(2);
  await expect(chatPage.getSendButton()).toBeInViewport();
  await chatPage.sendMessage();
  await expect(page.getByTestId("message-assistant")).toContainText(
    "Received image/png paste.png, Received application/pdf dropped.pdf",
    { timeout: 15_000 }
  );
});

test("rejects forged paths, unsupported video and missing files before saving", async ({
  page,
}) => {
  const api = page.request;
  const { user } = await (await api.get("/api/auth/session")).json();
  const id = crypto.randomUUID();
  const key = `${crypto.randomUUID()}.mp4`;
  await Promise.all(
    [
      `attachments/${user.id}/${id}/${key}`,
      `attachments/${crypto.randomUUID()}/${id}/${crypto.randomUUID()}.png`,
    ].map(async (pathname) => {
      const grant = await api.post("/api/files/upload", {
        data: {
          payload: {
            clientPayload: "openai/gpt-6.3-astra",
            multipart: false,
            pathname,
          },
          type: "blob.generate-presigned-url",
        },
      });
      expect(grant.status()).toBe(400);
    })
  );
  await Promise.all(
    [
      ["openai/gpt-6.3-astra", `/api/files/${id}/${key}`],
      ["google/gemini-4-neon", "https://example.org/file.mp4"],
      ["google/gemini-4-neon", `/api/files/${crypto.randomUUID()}/${key}`],
      ["google/gemini-4-neon", `/api/files/${id}/${key}`],
    ].map(async ([selectedChatModel, url]) => {
      const response = await api.post("/api/chat", {
        data: {
          id,
          message: {
            id: crypto.randomUUID(),
            parts: [
              {
                filename: "file.mp4",
                mediaType: "video/mp4",
                type: "file",
                url,
              },
            ],
            role: "user",
          },
          selectedChatModel,
          selectedVisibilityType: "private",
        },
      });
      expect(response.status()).toBe(400);
      expect((await response.json()).code).toBe("bad_request:attachment");
    })
  );
  const history = await api.get(`/api/messages?chatId=${id}`);
  expect((await history.json()).userId).toBeNull();
});

test("another registered account cannot open a private attachment", async ({
  browser,
  baseURL,
  chatPage,
  page,
}) => {
  await page.getByLabel("Add attachments").setInputFiles(pdf);
  await expect(
    page.getByRole("button", { name: "Remove notes.pdf" })
  ).toBeVisible({ timeout: 15_000 });
  await chatPage.sendMessage();
  await expect(page.getByTestId("message-assistant")).toContainText(
    "Received application/pdf notes.pdf",
    { timeout: 15_000 }
  );
  const url = await page
    .getByRole("link", { name: "Open notes.pdf in a new tab" })
    .getAttribute("href");
  if (!url) {
    throw new Error("Missing PDF URL");
  }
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
    const response = await other.request.get(url, { maxRedirects: 0 });
    expect(response.status()).toBe(403);
    const own = await page.request.get(url, { maxRedirects: 0 });
    expect(own.status()).toBe(307);
    expect(own.headers()["cache-control"]).toContain("no-store");
  } finally {
    await other.close();
  }
});
