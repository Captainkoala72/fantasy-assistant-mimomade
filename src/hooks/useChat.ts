/* ─────────────────────────────────────────────────────────
   useChat – core chat state & streaming logic
   ───────────────────────────────────────────────────────── */

"use client";

import { useState, useCallback, useRef } from "react";
import type {
  ChatMessage,
  ImageAttachment,
  ModelConfig,
  ContentPart,
  ProxyStreamEvent,
} from "@/types";
import {
  KIMI_PROXY_URL,
  MAX_IMAGE_SIZE_BYTES,
  ALLOWED_IMAGE_TYPES,
} from "@/config";

/* ── Helpers ─────────────────────────────────────────────── */

function uid(): string {
  return crypto.randomUUID();
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      // Strip data-URL prefix to get raw base64
      const base64 = result.split(",")[1] ?? "";
      resolve(base64);
    };
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.readAsDataURL(file);
  });
}

function validateImage(file: File): string | null {
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    return `Unsupported image type: ${file.type}. Use JPEG, PNG, WebP, or GIF.`;
  }
  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    return `Image too large (${(file.size / 1024 / 1024).toFixed(1)} MB). Max is ${MAX_IMAGE_SIZE_BYTES / 1024 / 1024} MB.`;
  }
  return null;
}

/** Build the messages array for the Kimi API from our chat history */
function buildApiMessages(
  history: ChatMessage[],
  systemPrompt: string,
): object[] {
  const messages: object[] = [];

  // System prompt
  if (systemPrompt.trim()) {
    messages.push({ role: "system", content: systemPrompt });
  }

  for (const msg of history) {
    if (msg.role === "user") {
      // User messages may have multimodal content parts
      if (msg.contentParts && msg.contentParts.length > 0) {
        messages.push({ role: "user", content: msg.contentParts });
      } else {
        messages.push({ role: "user", content: msg.content });
      }
    } else if (msg.role === "assistant") {
      const assistantMsg: Record<string, unknown> = {
        role: "assistant",
        content: msg.content,
      };
      if (msg.reasoning) {
        assistantMsg.reasoning_content = msg.reasoning;
      }
      if (msg.toolCalls && msg.toolCalls.length > 0) {
        assistantMsg.tool_calls = msg.toolCalls.map((tc) => ({
          id: tc.id,
          type: tc.type,
          function: { name: tc.name, arguments: tc.arguments },
        }));
      }
      messages.push(assistantMsg);
    } else if (msg.role === "tool") {
      messages.push({
        role: "tool",
        tool_call_id: msg.toolCallId,
        name: msg.toolName,
        content: msg.content,
      });
    }
  }

  return messages;
}

/* ── Hook ────────────────────────────────────────────────── */

export function useChat() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  /** Clear all messages */
  const clearChat = useCallback(() => {
    abortRef.current?.abort();
    setMessages([]);
    setIsStreaming(false);
    setError(null);
  }, []);

  /** Stop the current generation */
  const stopGeneration = useCallback(() => {
    abortRef.current?.abort();
  }, []);

  /** Add images as attachments – returns validated ImageAttachment[] */
  const processImages = useCallback(
    async (files: File[]): Promise<ImageAttachment[]> => {
      const attachments: ImageAttachment[] = [];
      const errors: string[] = [];

      for (const file of files) {
        const validationError = validateImage(file);
        if (validationError) {
          errors.push(validationError);
          continue;
        }
        try {
          const base64 = await fileToBase64(file);
          attachments.push({
            id: uid(),
            name: file.name,
            mimeType: file.type,
            base64,
            previewUrl: URL.createObjectURL(file),
            sizeBytes: file.size,
          });
        } catch {
          errors.push(`Failed to read ${file.name}`);
        }
      }

      if (errors.length > 0) {
        setError(errors.join("\n"));
      }

      return attachments;
    },
    [],
  );

  /** Send a message with optional image attachments */
  const sendMessage = useCallback(
    async (
      text: string,
      images: ImageAttachment[],
      apiKey: string,
      systemPrompt: string,
      modelConfig: ModelConfig,
    ) => {
      if (!text.trim() && images.length === 0) return;
      if (!apiKey) {
        setError("API key is required. Open Settings to add your key.");
        return;
      }

      setError(null);
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      // Build content parts for the user message
      const contentParts: ContentPart[] = [];
      if (images.length > 0) {
        for (const img of images) {
          contentParts.push({
            type: "image_url",
            image_url: { url: `data:${img.mimeType};base64,${img.base64}` },
          });
        }
      }
      if (text.trim()) {
        contentParts.push({ type: "text", text: text.trim() });
      }

      // Create user message for display
      const userMessage: ChatMessage = {
        id: uid(),
        role: "user",
        content: text.trim(),
        contentParts,
        timestamp: Date.now(),
      };

      // Create placeholder assistant message for streaming
      const assistantId = uid();
      const assistantMessage: ChatMessage = {
        id: assistantId,
        role: "assistant",
        content: "",
        reasoning: "",
        timestamp: Date.now(),
        isStreaming: true,
      };

      // Update state
      setMessages((prev) => [...prev, userMessage, assistantMessage]);
      setIsStreaming(true);

      try {
        // Build full conversation including the new user message
        const fullHistory = [
          ...messages,
          userMessage,
        ];

        const apiMessages = buildApiMessages(fullHistory, systemPrompt);

        const res = await fetch(KIMI_PROXY_URL, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            messages: apiMessages,
            apiKey,
            modelId: modelConfig.modelId,
            reasoningEffort: modelConfig.reasoningEffort,
            enableWebSearch: modelConfig.enableWebSearch,
          }),
          signal: controller.signal,
        });

        if (!res.ok) {
          const errBody = await res.text().catch(() => "");
          throw new Error(errBody || `API returned ${res.status}`);
        }

        if (!res.body) {
          throw new Error("No response body");
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";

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

            let event: ProxyStreamEvent;
            try {
              event = JSON.parse(payload) as ProxyStreamEvent;
            } catch {
              continue;
            }

            switch (event.type) {
              case "content":
                setMessages((prev) =>
                  prev.map((m) =>
                    m.id === assistantId
                      ? { ...m, content: m.content + event.text }
                      : m,
                  ),
                );
                break;

              case "reasoning":
                setMessages((prev) =>
                  prev.map((m) =>
                    m.id === assistantId
                      ? { ...m, reasoning: (m.reasoning ?? "") + event.text }
                      : m,
                  ),
                );
                break;

              case "tool_call_start":
                setMessages((prev) =>
                  prev.map((m) =>
                    m.id === assistantId
                      ? {
                          ...m,
                          content:
                            m.content +
                            `\n\n🔍 *Searching the web...*`,
                        }
                      : m,
                  ),
                );
                break;

              case "tool_call_result":
                // Remove the searching indicator
                setMessages((prev) =>
                  prev.map((m) =>
                    m.id === assistantId
                      ? {
                          ...m,
                          content: m.content.replace(
                            /\n\n🔍 \*Searching the web\.\.\*/,
                            "",
                          ),
                        }
                      : m,
                  ),
                );
                break;

              case "error":
                setError(event.message);
                break;

              case "done":
                break;
            }
          }
        }

        // Mark streaming as complete
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId
              ? { ...m, isStreaming: false, reasoning: m.reasoning || undefined }
              : m,
          ),
        );
      } catch (err: unknown) {
        if (err instanceof DOMException && err.name === "AbortError") {
          // User cancelled – mark streaming done
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId ? { ...m, isStreaming: false } : m,
            ),
          );
          return;
        }
        const message =
          err instanceof Error ? err.message : "Unknown error occurred";
        setError(message);
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId
              ? { ...m, isStreaming: false, error: message }
              : m,
          ),
        );
      } finally {
        setIsStreaming(false);
      }
    },
    [messages],
  );

  return {
    messages,
    isStreaming,
    error,
    setError,
    sendMessage,
    clearChat,
    stopGeneration,
    processImages,
  };
}
