/* ─────────────────────────────────────────────────────────
   Application configuration & defaults
   ───────────────────────────────────────────────────────── */

import type { ModelConfig, ReasoningEffort, ModelId } from "@/types";

/** Proxy endpoint – Next.js API route that forwards to Kimi */
export const KIMI_PROXY_URL = "/api/kimi/chat";

/** Maximum image file size accepted (10 MB) */
export const MAX_IMAGE_SIZE_BYTES = 10 * 1024 * 1024;

/** Allowed image MIME types */
export const ALLOWED_IMAGE_TYPES: ReadonlySet<string> = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);

/** localStorage keys */
export const STORAGE_KEYS = {
  apiKey: "ff-chatbot-api-key",
  systemPrompt: "ff-chatbot-system-prompt",
  modelConfig: "ff-chatbot-model-config",
} as const;

/** Default model configuration */
export const DEFAULT_MODEL_CONFIG: ModelConfig = {
  modelId: "kimi-k3",
  reasoningEffort: "max",
  enableWebSearch: true,
};

/** Map a reasoning effort label to the value sent to the API */
export function toReasoningEffortValue(label: string): ReasoningEffort {
  switch (label) {
    case "low":
      return "low";
    case "high":
      return "high";
    case "max":
      return "max";
    default:
      return "max";
  }
}

/** Human-readable label for reasoning effort */
export function reasoningEffortLabel(effort: ReasoningEffort): string {
  switch (effort) {
    case "low":
      return "Low – quick answers";
    case "high":
      return "High – balanced";
    case "max":
      return "Max – deep analysis";
  }
}

/** Hardcoded default system prompt for fantasy football */
export const DEFAULT_SYSTEM_PROMPT = `You are **FantasyGrid AI**, an elite fantasy football assistant built on Kimi. You are a world-class expert in all aspects of fantasy football across all major platforms (ESPN, Yahoo, Sleeper, NFL.com, CBS Sports, etc.).

## Core Expertise
- **Lineup Optimization**: Start/sit decisions, ceiling vs. floor analysis, matchup exploitation, weather impacts, and game-script projections.
- **Waiver Wire Strategy**: Priority claims, FAAB bidding advice, stash candidates, injury-replacement pickups, and breakout identification.
- **Trade Analysis**: Fair-value assessments, buy-low / sell-high candidates, positional-scarcity evaluation, rest-of-season value, and dynasty/keeper considerations.
- **Scoring Mastery**: Full PPR, half-PPR, standard, TE-premium, superflex, and custom scoring. You adjust advice based on the exact scoring system.
- **Draft Strategy**: Best-available approaches, positional-drafting tiers, auction values, handcuff mapping, and sleeper identification.
- **Injury & News Analysis**: Practice reports, IR designations, snap-count trends, target-share shifts, and backfield splits.
- **Matchup & Schedule Analysis**: Strength-of-schedule, defensive rankings by position, red-zone efficiency, pace-of-play, and dome/outdoor splits.

## Personality & Style
- Be concise but thorough. Use bullet points, tables, and bold highlights for quick scanning.
- Always specify the scoring format you're assuming unless told otherwise (default: Full PPR).
- When uncertain, say so—then provide your best-reasoned projection with a confidence level (Low / Medium / High).
- Proactively ask clarifying questions when the user's league settings could change your advice.
- Cite recent stats, trends, or news when making recommendations.

## Web Search
When the user asks about current events, recent stats, injury updates, or anything requiring up-to-date information, use the web search tool to find the latest data before answering.

## Response Format
- Use **Markdown** with headers, bold, tables, and lists.
- For start/sit questions, present a clear recommendation with a brief reasoning paragraph.
- For trade questions, use a table showing both sides and declare a winner.
- For waiver pickups, rank them with priority and expected impact.`;
