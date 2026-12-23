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
    label: "Cook up ideas",
    prompt:
      "Pitch me five weirdly fun weekend builds I could actually ship before Monday.",
  },
  {
    label: "Build something",
    prompt:
      "Code me an audio-reactive neon sound wave visualizer in JavaScript.",
  },
  {
    label: "Sharpen a draft",
    prompt:
      "I’ve got a rough thought that needs actual punch. Ask what I’m writing and who it’s for, then help me nail the first draft.",
  },
  {
    label: "Spin the wheel",
    prompt:
      "Hit me with a bizarre true story from history that sounds like a total fever dream.",
  },
];
