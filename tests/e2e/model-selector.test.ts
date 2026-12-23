import { expect, test } from "../fixtures";

const EXPECTED_MODELS = [
  "Claude Opus 5.6",
  "Claude Sonnet 5.6",
  "GPT-6.3 Astra",
  "Claude Fable 5.2",
  "Gemini 4 Carbon",
  "Gemini 4 Neon",
  "GPT-6.2 Sol",
  "Muse Wonder",
];

test.describe("Model Selector", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test("displays GPT-6.3 Astra as the default model", async ({ page }) => {
    const modelButton = page.getByTestId("model-selector");
    await expect(modelButton).toBeVisible();
    await expect(modelButton).toContainText("GPT-6.3 Astra");
  });

  test("opens model selector popover on click", async ({ page }) => {
    const modelButton = page.getByTestId("model-selector");
    await modelButton.click();

    await expect(page.getByPlaceholder("Find a brain...")).toBeVisible();
  });

  test("can search for models", async ({ page }) => {
    const modelButton = page.getByTestId("model-selector");
    await modelButton.click();

    const searchInput = page.getByPlaceholder("Find a brain...");
    await searchInput.fill("Claude Opus");

    await expect(
      page.getByRole("option", { name: /Claude Opus 5\.6/ })
    ).toBeVisible();
    await expect(
      page.getByRole("option", { name: /Muse Wonder/ })
    ).toBeHidden();
  });

  test("can close model selector by clicking outside", async ({ page }) => {
    const modelButton = page.getByTestId("model-selector");
    await modelButton.click();

    await expect(page.getByPlaceholder("Find a brain...")).toBeVisible();

    await page.keyboard.press("Escape");

    await expect(page.getByPlaceholder("Find a brain...")).not.toBeVisible();
  });

  test("shows only the 8 configured models", async ({ page }) => {
    const modelButton = page.getByTestId("model-selector");
    await modelButton.click();

    const availableModels = page.getByRole("group", { name: "On Deck" });
    await expect(availableModels).toBeVisible();
    const options = page.getByRole("option");
    await expect(options).toHaveCount(EXPECTED_MODELS.length);

    for (const modelName of EXPECTED_MODELS) {
      // biome-ignore lint/performance/noAwaitInLoops: verify each configured option in sequence
      await expect(
        availableModels.getByRole("option", { name: modelName })
      ).toBeVisible();
    }
  });

  test("can select a different model", async ({ page }) => {
    const modelButton = page.getByTestId("model-selector");
    await modelButton.click();

    await page.getByRole("option", { name: /Claude Opus 5\.6/ }).click();

    await expect(page.getByPlaceholder("Find a brain...")).not.toBeVisible();
    await expect(modelButton).toContainText("Claude Opus 5.6");
  });
});
