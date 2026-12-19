// The model each agent calls, one entry per agent so each can change on its own.

import { BedrockModel } from "@strands-agents/sdk";

// Regional model id: Devstral 2 has no inference profile (neither geo nor global).
const DEVSTRAL_2 = "mistral.devstral-2-123b";

// maxTokens is always set: left unset, Bedrock reserves the model maximum
// against the account quota on every call.
export const MODELS = {
  gatekeeper: { modelId: DEVSTRAL_2, maxTokens: 100 },
  orchestrator: { modelId: DEVSTRAL_2, maxTokens: 1536 },

  // Its report is replayed in the orchestrator's context, so every token is paid
  // twice. Raised from 1024 to 2048, then 3072: a report on a broad question ran from 760 to past
  // 1024 tokens across identical runs, and a report cut at the limit throws
  // MaxTokensError, so the orchestrator got no report at all.
  code_explorer: { modelId: DEVSTRAL_2, maxTokens: 3072 },
};

/**
 * Builds the Bedrock model configured for one agent.
 * @param {keyof MODELS} agentName - Key of the MODELS entry.
 * @returns {BedrockModel}
 */
export function createModel(agentName) {
  const { modelId, maxTokens } = MODELS[agentName];
  return new BedrockModel({ modelId, maxTokens });
}
