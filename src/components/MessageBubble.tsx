/* ─────────────────────────────────────────────────────────
   MessageBubble – renders a single chat message
   ───────────────────────────────────────────────────────── */

"use client";

import { useState } from "react";
import type { ChatMessage } from "@/types";
import { MarkdownRenderer } from "./MarkdownRenderer";

interface Props {
  message: ChatMessage;
}

export function MessageBubble({ message }: Props) {
  const [showReasoning, setShowReasoning] = useState(false);
  const isUser = message.role === "user";
  const isAssistant = message.role === "assistant";
  const hasReasoning = isAssistant && !!message.reasoning;
  const isError = !!message.error;

  return (
    <div
      className={`flex gap-3 ${isUser ? "flex-row-reverse" : "flex-row"} group`}
    >
      {/* Avatar */}
      <div
        className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
          isUser
            ? "bg-lime-500 text-slate-900"
            : "bg-slate-700 text-lime-400"
        }`}
      >
        {isUser ? "🏈" : "⚡"}
      </div>

      {/* Bubble */}
      <div
        className={`relative max-w-[80%] min-w-0 ${
          isUser ? "items-end" : "items-start"
        }`}
      >
        {/* Reasoning toggle */}
        {hasReasoning && (
          <button
            onClick={() => setShowReasoning((p) => !p)}
            className="mb-1 flex items-center gap-1 text-[11px] text-slate-500 hover:text-lime-400 transition-colors"
          >
            <span
              className={`inline-block transition-transform ${showReasoning ? "rotate-90" : ""}`}
            >
              ▶
            </span>
            {showReasoning ? "Hide reasoning" : "Show reasoning"}
          </button>
        )}

        {/* Reasoning block */}
        {showReasoning && hasReasoning && (
          <div className="mb-2 p-3 rounded-lg bg-slate-800/40 border border-slate-700/30 text-xs text-slate-400 font-mono max-h-60 overflow-y-auto whitespace-pre-wrap">
            {message.reasoning}
          </div>
        )}

        {/* Message content */}
        <div
          className={`rounded-2xl px-4 py-3 text-sm leading-relaxed ${
            isUser
              ? "bg-lime-500/15 border border-lime-500/20 text-slate-100"
              : isError
                ? "bg-red-900/30 border border-red-500/30 text-red-200"
                : "bg-slate-800/60 border border-slate-700/40 text-slate-200"
          }`}
        >
          {/* Image thumbnails in user messages */}
          {isUser && message.contentParts && (
            <div className="flex gap-2 flex-wrap mb-2">
              {message.contentParts
                .filter((p) => p.type === "image_url")
                .map((part, i) => {
                  if (part.type === "image_url") {
                    return (
                      <img
                        key={i}
                        src={part.image_url.url}
                        alt="Attached image"
                        className="w-24 h-24 object-cover rounded-lg border border-slate-700/50"
                      />
                    );
                  }
                  return null;
                })}
            </div>
          )}

          {/* Text content */}
          {message.content ? (
            isUser ? (
              <p className="whitespace-pre-wrap">{message.content}</p>
            ) : (
              <div className="prose-chat">
                <MarkdownRenderer content={message.content} />
              </div>
            )
          ) : message.isStreaming ? (
            <div className="flex items-center gap-2 text-slate-500">
              <span className="inline-block w-2 h-2 rounded-full bg-lime-400 animate-pulse" />
              <span className="text-xs">Thinking...</span>
            </div>
          ) : null}

          {/* Error display */}
          {isError && (
            <p className="mt-2 text-xs text-red-400">⚠ {message.error}</p>
          )}

          {/* Streaming indicator */}
          {message.isStreaming && message.content && (
            <span className="inline-block w-1.5 h-4 bg-lime-400 animate-pulse ml-0.5 align-middle" />
          )}
        </div>

        {/* Timestamp */}
        <p
          className={`text-[10px] text-slate-600 mt-1 ${
            isUser ? "text-right" : "text-left"
          }`}
        >
          {new Date(message.timestamp).toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          })}
        </p>
      </div>
    </div>
  );
}
