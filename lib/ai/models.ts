export const DEFAULT_CHAT_MODEL = "openai/gpt-6.3-astra";

export const titleModel = {
  description: "Fast model for title generation",
  gatewayOrder: ["fireworks", "bedrock"],
  id: "moonshotai/kimi-k2.5",
  name: "Kimi K2.5",
  provider: "moonshotai",
};

export type ModelCapabilities = {
  tools: boolean;
  vision: boolean;
  file: boolean;
  video: boolean;
  reasoning: boolean;
};

export type ChatModel = {
  id: string;
  name: string;
  provider: string;
  description: string;
  gatewayOrder?: string[];
  reasoningEffort?: "none" | "minimal" | "low" | "medium" | "high";
};

export const chatModels: ChatModel[] = [
  {
    description: "Anthropic flagship model for agentic coding and complex work",
    id: "anthropic/claude-opus-5.6",
    name: "Claude Opus 5.6",
    provider: "anthropic",
  },
  {
    description: "Anthropic model for everyday coding and knowledge work",
    id: "anthropic/claude-sonnet-5.6",
    name: "Claude Sonnet 5.6",
    provider: "anthropic",
  },
  {
    description:
      "OpenAI flagship reasoning model for complex coding, design, and research",
    id: "openai/gpt-6.3-astra",
    name: "GPT-6.3 Astra",
    provider: "openai",
  },
  {
    description:
      "Fast Anthropic reasoning model for agentic coding and research",
    id: "anthropic/claude-fable-5.2",
    name: "Claude Fable 5.2",
    provider: "anthropic",
  },
  {
    description:
      "Google reasoning model for complex engineering and agentic workflows",
    id: "google/gemini-4-carbon",
    name: "Gemini 4 Carbon",
    provider: "google",
  },
  {
    description: "Fast Google multimodal reasoning model with low latency",
    id: "google/gemini-4-neon",
    name: "Gemini 4 Neon",
    provider: "google",
  },
  {
    description: "OpenAI reasoning model for text, images, and tool use",
    id: "openai/gpt-6.2-sol",
    name: "GPT-6.2 Sol",
    provider: "openai",
  },
  {
    description:
      "Meta frontier model for coding, long-running agents, and computer use",
    id: "meta/muse-wonder-1.0",
    name: "Muse Wonder",
    provider: "meta",
  },
];

// Snapshot of Gateway input modalities for the curated models. Keep the
// picker usable while discovery loads and during metadata outages.
export function defaultCapabilities(modelId: string): ModelCapabilities {
  const known = allowedModelIds.has(modelId);
  return {
    file: known,
    reasoning: false,
    tools: true,
    video:
      modelId === "google/gemini-4-carbon" ||
      modelId === "google/gemini-4-neon",
    vision: known,
  };
}

export async function getModelCapabilities(
  modelId: string
): Promise<ModelCapabilities> {
  const fallback = defaultCapabilities(modelId);
  try {
    const res = await fetch(
      `https://ai-gateway.vercel.sh/v1/models/${modelId}/endpoints`,
      { next: { revalidate: 86_400 }, signal: AbortSignal.timeout(3000) }
    );
    if (!res.ok) {
      return fallback;
    }

    const { data } = await res.json();
    const inputs = data?.architecture?.input_modalities;
    if (!Array.isArray(inputs) || !inputs.length) {
      return fallback;
    }
    return {
      file: inputs.includes("file"),
      reasoning:
        data?.endpoints?.some((endpoint: { supported_parameters?: string[] }) =>
          endpoint.supported_parameters?.includes("reasoning")
        ) ?? false,
      tools: true,
      video: inputs.includes("video"),
      vision: inputs.includes("image"),
    };
  } catch {
    return fallback;
  }
}

export async function getCapabilities(): Promise<
  Record<string, ModelCapabilities>
> {
  const entries = await Promise.all(
    chatModels.map(
      async ({ id }) => [id, await getModelCapabilities(id)] as const
    )
  );
  return Object.fromEntries(entries);
}

export const isDemo = process.env.IS_DEMO === "1";

type GatewayModel = {
  id: string;
  name: string;
  type?: string;
  tags?: string[];
};

export type GatewayModelWithCapabilities = ChatModel & {
  capabilities: ModelCapabilities;
};

export async function getAllGatewayModels(): Promise<
  GatewayModelWithCapabilities[]
> {
  try {
    const res = await fetch("https://ai-gateway.vercel.sh/v1/models", {
      next: { revalidate: 86_400 },
    });
    if (!res.ok) {
      return [];
    }

    const json = await res.json();
    return (json.data ?? [])
      .filter((m: GatewayModel) => m.type === "language")
      .map((m: GatewayModel) => ({
        capabilities: {
          file: m.tags?.includes("file-input") ?? false,
          reasoning: m.tags?.includes("reasoning") ?? false,
          tools: m.tags?.includes("tool-use") ?? false,
          video: m.tags?.includes("video-input") ?? false,
          vision: m.tags?.includes("vision") ?? false,
        },
        description: "",
        id: m.id,
        name: m.name,
        provider: m.id.split("/")[0],
      }));
  } catch {
    return [];
  }
}

export function getActiveModels(): ChatModel[] {
  return chatModels;
}

export const allowedModelIds = new Set(chatModels.map((m) => m.id));

export const modelsByProvider = chatModels.reduce(
  (acc, model) => {
    if (!acc[model.provider]) {
      acc[model.provider] = [];
    }
    acc[model.provider].push(model);
    return acc;
  },
  {} as Record<string, ChatModel[]>
);

export type ModelAvailability = "healthy" | "impacted" | "unknown";

type GatewayEndpoint = {
  provider_name?: string;
  status?: number;
  uptime_last_15m?: number;
  uptime_last_1h?: number;
  latency_last_1h?: {
    p50?: number;
    p95?: number;
  };
};

const PROVIDER_IMPACTED_UPTIME_THRESHOLD = 99;
const PROVIDER_IMPACTED_P50_MS = 10_000;
const PROVIDER_IMPACTED_P95_MS = 30_000;

function isEndpointImpacted(endpoint: GatewayEndpoint) {
  return (
    (endpoint.status !== undefined && endpoint.status !== 0) ||
    (endpoint.uptime_last_15m !== undefined &&
      endpoint.uptime_last_15m < PROVIDER_IMPACTED_UPTIME_THRESHOLD) ||
    (endpoint.uptime_last_1h !== undefined &&
      endpoint.uptime_last_1h < PROVIDER_IMPACTED_UPTIME_THRESHOLD) ||
    (endpoint.latency_last_1h?.p50 !== undefined &&
      endpoint.latency_last_1h.p50 > PROVIDER_IMPACTED_P50_MS) ||
    (endpoint.latency_last_1h?.p95 !== undefined &&
      endpoint.latency_last_1h.p95 > PROVIDER_IMPACTED_P95_MS)
  );
}

export async function getModelAvailability(
  modelId: string
): Promise<ModelAvailability> {
  const model = chatModels.find((item) => item.id === modelId);

  if (!model) {
    return "unknown";
  }

  try {
    const res = await fetch(
      `https://ai-gateway.vercel.sh/v1/models/${model.id}/endpoints`,
      { next: { revalidate: 60 } }
    );
    if (!res.ok) {
      return "unknown";
    }

    const json = await res.json();
    const endpoints = (json.data?.endpoints ?? []) as GatewayEndpoint[];

    if (endpoints.length === 0) {
      return "unknown";
    }

    return endpoints.some(isEndpointImpacted) ? "impacted" : "healthy";
  } catch {
    return "unknown";
  }
}
