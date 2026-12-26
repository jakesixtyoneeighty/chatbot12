import { expect, test } from "../fixtures";

for (const prompt of ["Test Gateway rejection", "Test empty stream"]) {
  test(`${prompt} leaves no blank assistant message and chat recovers`, async ({
    chatPage,
    page,
  }) => {
    await chatPage.goto();
    const response = page.waitForResponse("**/api/chat");
    await chatPage.sendUserMessage(prompt);
    const stream = await response;
    expect(stream.status()).toBe(200);
    if (prompt === "Test Gateway rejection") {
      await expect(
        page.getByText("check AI Gateway access", { exact: false })
      ).toBeVisible();
      await expect(page.getByText("Private mock provider details")).toHaveCount(
        0
      );
    }
    await expect(
      page.getByText("No reply came through.", { exact: false })
    ).toBeVisible();
    await expect(page.getByTestId("message-assistant")).toHaveCount(0);
    const chatId = new URL(page.url()).pathname.split("/").at(-1);
    const history = await page.request.get(`/api/messages?chatId=${chatId}`);
    expect((await history.json()).messages).toEqual([
      expect.objectContaining({ role: "user" }),
    ]);

    await page.reload();
    await expect(chatPage.getInput()).toHaveCount(1);
    await expect(
      page.getByText("No reply came through.", { exact: false })
    ).toBeVisible();
    await chatPage.sendUserMessage("Hello");
    await expect(page.getByTestId("message-assistant")).toContainText(
      "How can I help you today?"
    );
    await expect(
      page.getByText("No reply came through.", { exact: false })
    ).toHaveCount(0);
  });
}
