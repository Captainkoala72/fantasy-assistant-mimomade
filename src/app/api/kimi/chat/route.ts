/* ─────────────────────────────────────────────────────────
   POST /api/kimi/chat
   Proxies chat requests to the Kimi (Moonshot AI) API.
   Handles the $web_search tool-call loop server-side and
   streams status events + final content back via SSE.
   ───────────────────────────────────────────────────────── */

import { NextRequest } from "next/server";

/* ── Wire types (subset of Kimi API) ─────────────────────── */

interface KimiMessage {
  role: "system" | "user" | "assistant" | "tool";
  content: string | ContentPart[];
  tool_calls?: KimiToolCall[];
  tool_call_id?: string;
  name?: string;
  reasoning_content?: string;
}

type ContentPart =
  | { type: "text"; text: string }
  | { type: "image_url"; image_url: { url: string } };

interface KimiToolCall {
  id: string;
  type: string;
  function: { name: string; arguments: string };
}

interface StreamChoiceDelta {
  role?: string;
  content?: string | null;
  reasoning_content?: string | null;
  tool_calls?: {
    index: number;
    id?: string;
    type?: string;
    function?: { name?: string; arguments?: string };
  }[];
}

interface StreamChoice {
  index: number;
  delta: StreamChoiceDelta;
  finish_reason: string | null;
}

interface StreamChunk {
  choices: StreamChoice[];
}

/* ── SSE helpers ─────────────────────────────────────────── */

function sseEvent(data: Record<string, unknown>): string {
  return `data: ${JSON.stringify(data)}\n\n`;
}

/* ── Build the Kimi tools array ──────────────────────────── */

function buildKimiTools(enableWebSearch: boolean): object[] {
  if (!enableWebSearch) return [];
  return [
    {
      type: "builtin_function",
      function: { name: "$web_search" },
    },
  ];
}

/* ── Single Kimi streaming call (non-looping) ───────────── */

async function kimiStreamCall(
  messages: KimiMessage[],
  apiKey: string,
  modelId: string,
  reasoningEffort: string,
  tools: object[],
  signal: AbortSignal,
): Promise<Response> {
  const body: Record<string, unknown> = {
    model: modelId,
    messages,
    stream: true,
    stream_options: { include_usage: true },
    reasoning_effort: reasoningEffort,
  };
  if (tools.length > 0) {
    body.tools = tools;
    body.tool_choice = "auto";
  }

  const res = await fetch("https://api.moonshot.ai/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify(body),
    signal,
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "Unknown error");
    throw new Error(`Kimi API error ${res.status}: ${errText}`);
  }

  return res;
}

/* ── Route handler ───────────────────────────────────────── */

export async function POST(req: NextRequest) {
  let body: {
    messages: KimiMessage[];
    apiKey: string;
    modelId: string;
    reasoningEffort: string;
    enableWebSearch: boolean;
  };

  try {
    body = await req.json();
  } catch {
    return new Response(
      JSON.stringify({ error: "Invalid JSON body" }),
      { status: 400, headers: { "Content-Type": "application/json" } },
    );
  }

  const { messages, apiKey, modelId, reasoningEffort, enableWebSearch } = body;

  if (!apiKey || typeof apiKey !== "string") {
    return new Response(
      JSON.stringify({ error: "Missing apiKey" }),
      { status: 400, headers: { "Content-Type": "application/json" } },
    );
  }

  if (!messages || !Array.isArray(messages) || messages.length === 0) {
    return new Response(
      JSON.stringify({ error: "Messages array is required" }),
      { status: 400, headers: { "Content-Type": "application/json" } },
    );
  }

  const tools = buildKimiTools(enableWebSearch);

  /* ── SSE response stream ───────────────────────────────── */
  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (data: Record<string, unknown>) => {
        controller.enqueue(encoder.encode(sseEvent(data)));
      };

      try {
        const conversation = [...messages];
        let maxRounds = 6; // safety limit for tool-call loops

        while (maxRounds-- > 0) {
          const res = await kimiStreamCall(
            conversation,
            apiKey,
            modelId,
            reasoningEffort,
            tools,
            req.signal,
          );

          if (!res.body) {
            send({ type: "error", message: "Empty response from Kimi" });
            break;
          }

          const reader = res.body.getReader();
          const decoder = new TextDecoder();
          let buffer = "";

          // Accumulate the assistant message for the next round
          const assistantMsg: KimiMessage = {
            role: "assistant",
            content: "",
          };
          let finishReason: string | null = null;
          const toolCallsAcc: Record<
            number,
            { id: string; type: string; name: string; arguments: string }
          > = {};

          while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split("\n");
            buffer = lines.pop() ?? "";

            for (const line of lines) {
              const trimmed = line.trim();
              if (!trimmed || !trimmed.startsWith("data:")) continue;
              const payload = trimmed.slice(5).trim();
              if (payload === "[DONE]") continue;

              let chunk: StreamChunk;
              try {
                chunk = JSON.parse(payload);
              } catch {
                continue;
              }

              const choice = chunk.choices?.[0];
              if (!choice) continue;

              const delta = choice.delta;

              // Reasoning content
              if (delta.reasoning_content) {
                send({ type: "reasoning", text: delta.reasoning_content });
              }

              // Final content
              if (delta.content) {
                assistantMsg.content =
                  (assistantMsg.content as string) + delta.content;
                send({ type: "content", text: delta.content });
              }

              // Tool calls
              if (delta.tool_calls) {
                for (const tc of delta.tool_calls) {
                  if (!toolCallsAcc[tc.index]) {
                    toolCallsAcc[tc.index] = {
                      id: tc.id ?? "",
                      type: tc.type ?? "builtin_function",
                      name: "",
                      arguments: "",
                    };
                  }
                  const acc = toolCallsAcc[tc.index];
                  if (tc.id) acc.id = tc.id;
                  if (tc.type) acc.type = tc.type;
                  if (tc.function?.name) acc.name += tc.function.name;
                  if (tc.function?.arguments)
                    acc.arguments += tc.function.arguments;
                }
              }

              if (choice.finish_reason) {
                finishReason = choice.finish_reason;
              }
            }
          }

          // If no tool calls, we're done
          if (finishReason !== "tool_calls") {
            send({ type: "done" });
            break;
          }

          // Process tool calls
          const toolCallsArray = Object.values(toolCallsAcc);
          assistantMsg.tool_calls = toolCallsArray.map((tc) => ({
            id: tc.id,
            type: tc.type as "function" | "builtin_function",
            function: { name: tc.name, arguments: tc.arguments },
          }));
          assistantMsg.content = assistantMsg.content || "";

          // Add assistant message to conversation
          conversation.push(assistantMsg);

          // Execute each tool call
          for (const tc of toolCallsArray) {
            send({
              type: "tool_call_start",
              toolCallId: tc.id,
              name: tc.name,
            });

            if (tc.name === "$web_search") {
              // For $web_search, return the arguments as-is (per Kimi docs)
              send({
                type: "tool_call_result",
                toolCallId: tc.id,
                name: tc.name,
                result: tc.arguments,
              });

              conversation.push({
                role: "tool",
                tool_call_id: tc.id,
                name: tc.name,
                content: tc.arguments,
              });
            } else {
              // Unknown tool – send error back
              const errResult = `Error: unknown tool "${tc.name}"`;
              send({
                type: "tool_call_result",
                toolCallId: tc.id,
                name: tc.name,
                result: errResult,
              });
              conversation.push({
                role: "tool",
                tool_call_id: tc.id,
                name: tc.name,
                content: errResult,
              });
            }
          }
        }
      } catch (err: unknown) {
        const message =
          err instanceof Error ? err.message : "Unknown proxy error";
        if (!message.includes("abort")) {
          send({ type: "error", message });
        }
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
}
