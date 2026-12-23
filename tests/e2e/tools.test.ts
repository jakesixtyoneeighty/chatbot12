import { chatModels, DEFAULT_CHAT_MODEL } from "../../lib/ai/models";
import { expect, test } from "../fixtures";

for (const model of chatModels) {
  test(`${model.name} receives the shared tools and shows search sources`, async ({
    chatPage,
    page,
  }) => {
    if (model.id === DEFAULT_CHAT_MODEL) {
      await page.setViewportSize({ height: 720, width: 375 });
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.addInitScript(() => localStorage.setItem("theme", "light"));
    }
    await chatPage.goto();
    await chatPage.selectModel(model.name);
    const sent = page.waitForRequest("**/api/chat");
    await chatPage.sendUserMessage("Search the web for a test source");
    expect((await sent).postDataJSON().selectedChatModel).toBe(model.id);

    // The mock provider replies with the tools it actually received.
    const reply = page.getByTestId("message-assistant");
    const names = [
      "calculate",
      "getCurrentTime",
      "getWeather",
      "perplexity_search",
      "createDocument",
      "editDocument",
      "updateDocument",
      "requestSuggestions",
    ];
    await Promise.all(
      names.map((name) =>
        expect(reply).toContainText(name, { timeout: 15_000 })
      )
    );
    await reply.getByText("1 web source").click();
    await expect(
      reply.getByRole("link", { name: "Test source" })
    ).toHaveAttribute("href", "https://example.org/");
    await expect(reply.getByText("Unsafe source")).toHaveCount(0);

    if (model.id === DEFAULT_CHAT_MODEL) {
      await expect(chatPage.getStopButton()).toBeHidden();
      await page.reload();
      await reply.getByText("1 web source").click();
      await expect(
        reply.getByRole("link", { name: "Test source" })
      ).toBeVisible();
    }
  });
}
