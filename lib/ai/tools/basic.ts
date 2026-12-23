import { gateway, tool } from "ai";
import { z } from "zod";
import { getWeather } from "./get-weather";

const calculate = tool({
  description: "Calculate a single arithmetic operation, left operand first.",
  execute: ({ left, operation, right }) => {
    if (operation === "divide" && right === 0) {
      return { error: "Cannot divide by zero." };
    }
    const result = {
      add: () => left + right,
      divide: () => left / right,
      multiply: () => left * right,
      subtract: () => left - right,
    }[operation]();
    return Number.isFinite(result)
      ? { result }
      : { error: "Result outside the supported numeric range." };
  },
  inputSchema: z.object({
    left: z.number(),
    operation: z.enum(["add", "subtract", "multiply", "divide"]),
    right: z.number(),
  }),
});

const getCurrentTime = tool({
  description: "Get the current local date and time in an IANA time zone.",
  execute: ({ timeZone }) => {
    try {
      const formatter = new Intl.DateTimeFormat("en-US", {
        dateStyle: "full",
        timeStyle: "long",
        timeZone,
      });
      return { localTime: formatter.format(new Date()), timeZone };
    } catch {
      return {
        error: "Use a valid IANA time zone, for example America/Chicago.",
      };
    }
  },
  inputSchema: z.object({ timeZone: z.string().min(1).max(64) }),
});

export const basicTools = {
  calculate,
  getCurrentTime,
  getWeather,
  perplexity_search: gateway.tools.perplexitySearch({
    maxResults: 5,
    maxTokens: 3500,
    maxTokensPerPage: 800,
  }),
};
