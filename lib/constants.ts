import { generateDummyPassword } from "./db/utils";

export const isProductionEnvironment = process.env.NODE_ENV === "production";
export const isDevelopmentEnvironment = process.env.NODE_ENV === "development";
export const isTestEnvironment = Boolean(
  process.env.PLAYWRIGHT_TEST_BASE_URL ||
    process.env.PLAYWRIGHT ||
    process.env.CI_PLAYWRIGHT
);

export const guestRegex = /^guest-\d+$/;

export const DUMMY_PASSWORD = generateDummyPassword();

export const suggestions = [
  {
    label: "Brainstorm",
    prompt:
      "Give me five unusual ideas for a weekend project I could finish in a day.",
  },
  {
    label: "Write code",
    prompt: "Show me how to code an animated sound wave in JavaScript.",
  },
  {
    label: "Help me write",
    prompt:
      "Help me turn a rough thought into a clear first draft. Ask me what I’m writing and who it’s for.",
  },
  {
    label: "Surprise me",
    prompt: "Tell me a true story from history that sounds completely made up.",
  },
];
