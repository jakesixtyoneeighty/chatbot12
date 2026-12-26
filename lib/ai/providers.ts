import { createGateway, customProvider, gateway } from "ai";
import { isTestEnvironment } from "../constants";
import { chatModels, titleModel } from "./models";

// In the installed Gateway SDK an explicit empty key skips environment key
// lookup and lets the SDK resolve a fresh Vercel OIDC token per request.
const modelGateway =
  process.env.VERCEL === "1" ? createGateway({ apiKey: "" }) : gateway;

export const myProvider = isTestEnvironment
  ? (() => {
      const {
        chatModel,
        titleModel: mockTitleModel,
      } = require("./models.mock");
      return customProvider({
        languageModels: {
          ...Object.fromEntries(
            chatModels.map((model) => [model.id, chatModel])
          ),
          "chat-model": chatModel,
          "title-model": mockTitleModel,
        },
      });
    })()
  : null;

export function getLanguageModel(modelId: string) {
  if (isTestEnvironment && myProvider) {
    return myProvider.languageModel(modelId);
  }

  return modelGateway.languageModel(modelId);
}

export function getTitleModel() {
  if (isTestEnvironment && myProvider) {
    return myProvider.languageModel("title-model");
  }
  return modelGateway.languageModel(titleModel.id);
}
