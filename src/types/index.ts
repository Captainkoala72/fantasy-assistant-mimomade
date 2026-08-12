/* ─────────────────────────────────────────────────────────
   Shared TypeScript types for the Fantasy-FF Chatbot
   ───────────────────────────────────────────────────────── */

/** Kimi model identifiers – extend as Moonshot ships new models */
export type ModelId = "kimi-k3" | "kimi-k2.6" | "kimi-k2.7-code";

/** Reasoning effort levels supported by Kimi K3 */
export type ReasoningEffort = "low" | "high" | "max";

/** Configuration the user can tweak at runtime */
export interface ModelConfig {
  modelId: ModelId;
  reasoningEffort: ReasoningEffort;
  enableWebSearch: boolean;
}

/** Image attachment held in memory before being sent */
export interface ImageAttachment {
  id: string;
  name: string;
  mimeType: string;
  base64: string;          // raw base64, no data-URL prefix
  previewUrl: string;      // data-URL for thumbnail display
  sizeBytes: number;
}

/** Content block sent inside a user message */
export type ContentPart =
  | { type: "text"; text: string }
  | { type: "image_url"; image_url: { url: string } };

/** A single chat message in the UI */
export interface ChatMessage {
  id: string;
  role: "system" | "user" | "assistant" | "tool";
  content: string;                   // display text (empty during tool-call)
  contentParts?: ContentPart[];      // multimodal parts for user messages
  reasoning?: string;                // K3 reasoning_content
  toolCalls?: ToolCallInfo[];        // assistant tool-call requests
  toolCallId?: string;               // for role=tool messages
  toolName?: string;                 // for role=tool messages
  timestamp: number;
  isStreaming?: boolean;
  error?: string;
}

/** Minimal representation of a tool call returned by the API */
export interface ToolCallInfo {
  id: string;
  type: "function" | "builtin_function";
  name: string;
  arguments: string;      // raw JSON string
}

/* ── Kimi API wire types (subset we actually use) ────────── */

export interface KimiToolCallDelta {
  index: number;
  id?: string;
  type?: string;
  function?: {
    name?: string;
    arguments?: string;
  };
}

export interface KimiStreamChoice {
  index: number;
  delta: {
    role?: string;
    content?: string;
    reasoning_content?: string;
    tool_calls?: KimiToolCallDelta[];
  };
  finish_reason: string | null;
}

export interface KimiStreamChunk {
  id: string;
  object: string;
  created: number;
  model: string;
  choices: KimiStreamChoice[];
}

/** Status events streamed from the proxy API */
export type ProxyStreamEvent =
  | { type: "content"; text: string }
  | { type: "reasoning"; text: string }
  | { type: "tool_call_start"; toolCallId: string; name: string }
  | { type: "tool_call_result"; toolCallId: string; name: string; result: string }
  | { type: "error"; message: string }
  | { type: "done" };
