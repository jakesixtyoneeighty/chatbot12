import type { LanguageModelV4CallOptions } from "@ai-sdk/provider";
import type { LanguageModel } from "ai";

const mockResponses: Record<string, string> = {
  default: "This is a mock response for testing.",
  greeting: "Hello! How can I help you today?",
  weather: "The weather in San Francisco is sunny and 72°F.",
};

const mockUsage = {
  inputTokens: { cacheRead: 0, cacheWrite: 0, noCache: 10, total: 10 },
  outputTokens: { reasoning: 0, text: 20, total: 20 },
};

function getResponseForPrompt(prompt: unknown): string {
  const promptStr = JSON.stringify(prompt).toLowerCase();

  if (promptStr.includes("weather") || promptStr.includes("temperature")) {
    return mockResponses.weather;
  }
  if (
    promptStr.includes("hello") ||
    promptStr.includes("hi") ||
    promptStr.includes("hey")
  ) {
    return mockResponses.greeting;
  }

  return mockResponses.default;
}

function profileStatus(prompt: LanguageModelV4CallOptions["prompt"]) {
  const system = prompt.find((message) => message.role === "system");
  if (!system?.content.includes("<user_profile>")) {
    return "No profile supplied.";
  }
  return system.content.includes('"name":"River"')
    ? "Test profile received."
    : "Unexpected profile.";
}

const createMockModel = (): LanguageModel =>
  ({
    defaultObjectGenerationMode: "tool",
    doGenerate: async ({ prompt }: { prompt: unknown }) => ({
      content: [{ text: getResponseForPrompt(prompt), type: "text" }],
      finishReason: "stop",
      usage: mockUsage,
      warnings: [],
    }),
    doStream: ({ prompt, tools = [] }: LanguageModelV4CallOptions) => {
      const lastMessage = prompt.at(-1);
      const testInput =
        lastMessage?.role === "user"
          ? lastMessage.content.find((part) => part.type === "text")?.text
          : undefined;
      if (testInput === "Test Gateway rejection") {
        throw Object.assign(new Error("Private mock provider details"), {
          statusCode: 401,
        });
      }
      const checkProfile =
        lastMessage?.role === "user" &&
        lastMessage.content.some(
          (part) => part.type === "text" && part.text === "Check test profile"
        );
      const search =
        lastMessage?.role === "user" &&
        lastMessage.content.some(
          (part) =>
            part.type === "text" &&
            part.text === "Search the web for a test source"
        );
      const searchTool = tools.find(
        (item) =>
          item.type === "provider" && item.id === "gateway.perplexity_search"
      );
      const attached =
        lastMessage?.role === "user"
          ? lastMessage.content.filter((part) => part.type === "file")
          : [];
      const response = attached.length
        ? attached
            .map((part) => {
              const signed =
                part.data.type === "url" &&
                part.data.url.searchParams.has("vercel-blob-signature");
              return signed
                ? `Received ${part.mediaType} ${part.filename}`
                : "Missing signed file";
            })
            .join(", ")
        : checkProfile
          ? profileStatus(prompt)
          : search
            ? tools.map((item) => item.name).join(", ")
            : getResponseForPrompt(lastMessage);
      const words =
        testInput === "Test empty stream" ? [] : response.split(" ");

      return {
        stream: new ReadableStream({
          async start(controller) {
            if (search && searchTool) {
              const call = {
                toolCallId: crypto.randomUUID(),
                toolName: searchTool.name,
              };
              controller.enqueue({
                ...call,
                input: JSON.stringify({ query: "test source" }),
                providerExecuted: true,
                type: "tool-call",
              });
              controller.enqueue({
                ...call,
                result: {
                  id: "test-search",
                  results: [
                    {
                      snippet: "Example",
                      title: "Test source",
                      url: "https://example.org/",
                    },
                    {
                      snippet: "",
                      title: "Unsafe source",
                      url: "javascript:void(0)",
                    },
                  ],
                },
                type: "tool-result",
              });
            }
            controller.enqueue({ id: "t1", type: "text-start" });
            await words.reduce<Promise<void>>(async (previous, word) => {
              await previous;
              controller.enqueue({
                delta: `${word} `,
                id: "t1",
                type: "text-delta",
              });
              await new Promise((resolve) => {
                setTimeout(resolve, 10);
              });
            }, Promise.resolve());
            controller.enqueue({ id: "t1", type: "text-end" });
            controller.enqueue({
              finishReason: "stop",
              type: "finish",
              usage: mockUsage,
            });
            controller.close();
          },
        }),
      };
    },
    modelId: "mock-model",
    provider: "mock",
    specificationVersion: "v4",
    supportedUrls: { "*/*": [/^https:\/\//] },
  }) as unknown as LanguageModel;

const createMockTitleModel = (): LanguageModel =>
  ({
    defaultObjectGenerationMode: "tool",
    doGenerate: async () => ({
      content: [{ text: "Test Conversation", type: "text" }],
      finishReason: "stop",
      usage: {
        inputTokens: { cacheRead: 0, cacheWrite: 0, noCache: 5, total: 5 },
        outputTokens: { reasoning: 0, text: 5, total: 5 },
      },
      warnings: [],
    }),
    doStream: () => ({
      stream: new ReadableStream({
        start(controller) {
          controller.enqueue({ id: "t1", type: "text-start" });
          controller.enqueue({
            delta: "Test Conversation",
            id: "t1",
            type: "text-delta",
          });
          controller.enqueue({ id: "t1", type: "text-end" });
          controller.enqueue({
            finishReason: "stop",
            type: "finish",
            usage: {
              inputTokens: {
                cacheRead: 0,
                cacheWrite: 0,
                noCache: 5,
                total: 5,
              },
              outputTokens: { reasoning: 0, text: 5, total: 5 },
            },
          });
          controller.close();
        },
      }),
    }),
    modelId: "mock-title-model",
    provider: "mock",
    specificationVersion: "v3",
    supportedUrls: {},
  }) as unknown as LanguageModel;

export const chatModel = createMockModel();
export const titleModel = createMockTitleModel();
