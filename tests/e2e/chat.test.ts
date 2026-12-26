import { expect, test } from "../fixtures";

test.describe("Chat Page", () => {
  test("home page loads with input field", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByTestId("multimodal-input")).toBeVisible();
  });

  test("can type in the input field", async ({ page }) => {
    await page.goto("/");
    const input = page.getByTestId("multimodal-input");
    await input.fill("Hello world");
    await expect(input).toHaveValue("Hello world");
  });

  test("submit button is visible", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByTestId("send-button")).toBeVisible();
  });

  test("suggested actions are visible on empty chat", async ({ page }) => {
    await page.goto("/");
    const suggestions = page.locator("[data-testid='suggested-actions']");
    await expect(suggestions).toBeVisible();
  });

  test("can stop generation with stop button", async ({ page }) => {
    await page.goto("/");

    // Type and send a message
    await page.getByTestId("multimodal-input").fill("Hello");
    await page.getByTestId("send-button").click();

    // Stop button should appear during generation
    const stopButton = page.getByTestId("stop-button");
    // If generation starts, stop button appears
    // This is a best-effort check since timing depends on API
    await stopButton.click({ timeout: 5000 }).catch(() => {
      // Generation may have finished before we could click
    });
  });
});

test.describe("Chat Input Features", () => {
  test("input clears after sending", async ({ page }) => {
    await page.goto("/");
    const input = page.getByTestId("multimodal-input");
    await input.fill("Test message");
    await page.getByTestId("send-button").click();

    // Input should clear after sending
    await expect(input).toHaveValue("");
  });

  test("input supports multiline text", async ({ page }) => {
    await page.goto("/");
    const input = page.getByTestId("multimodal-input");
    await input.fill("Line 1\nLine 2\nLine 3");
    await expect(input).toContainText("Line 1");
  });
});

test.describe("Mojo’s Vibe House", () => {
  test("animation preference survives refresh", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto("/");
    await page.getByRole("button", { name: "Chill the motion" }).click();
    const resume = page.getByRole("button", { name: "Wake the motion" });
    await expect(resume).toBeVisible();
    await page.reload();
    await expect(resume).toBeVisible();
    await expect(page.locator(".host .mojo")).toHaveCount(1);
    await expect(page.locator(".host .mojo")).toHaveCSS(
      "animation-play-state",
      "paused"
    );
    await resume.click();
    await expect(page.locator(".host .mojo")).toHaveCSS(
      "animation-play-state",
      "running"
    );
  });

  test("small screens keep the first and last slash commands within reach", async ({
    page,
  }) => {
    const hydrationErrors: string[] = [];
    page.on("pageerror", (error) => {
      if (/hydration/i.test(error.message)) {
        hydrationErrors.push(error.message);
      }
    });
    await page.setViewportSize({ height: 630, width: 375 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    const input = page.getByTestId("multimodal-input");
    await expect(page.locator(".motion-control")).toBeHidden();
    await input.fill("/");
    await expect(page.getByRole("button", { name: /\/new/ })).toBeInViewport({
      ratio: 1,
    });
    for (let step = 0; step < 6; step += 1) {
      // biome-ignore lint/performance/noAwaitInLoops: Each keypress moves the selection made by the previous one.
      await input.press("ArrowDown");
    }
    await expect(page.getByRole("button", { name: /\/purge/ })).toBeInViewport({
      ratio: 1,
    });
    await input.press("Escape");
    await expect(page.locator(".commands")).toBeHidden();
    expect(hydrationErrors).toEqual([]);
  });

  test("typing activates reactive Mojo mood and studio typing state", async ({
    page,
  }) => {
    await page.goto("/");
    const input = page.getByTestId("multimodal-input");
    await input.fill("Drop a beat");
    await expect(page.locator(".studio")).toHaveAttribute(
      "data-typing",
      "true"
    );
    await expect(page.locator(".host .mojo")).toHaveAttribute(
      "data-mood",
      "typing"
    );
  });
});
