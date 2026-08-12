/* ─────────────────────────────────────────────────────────
   ChatThread – scrollable message list with auto-scroll
   ───────────────────────────────────────────────────────── */

"use client";

import { useEffect, useRef } from "react";
import type { ChatMessage } from "@/types";
import { MessageBubble } from "./MessageBubble";

interface Props {
  messages: ChatMessage[];
  isStreaming: boolean;
}

export function ChatThread({ messages, isStreaming }: Props) {
  const bottomRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom on new messages / streaming content
  useEffect(() => {
    const el = bottomRef.current;
    if (el) {
      el.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isStreaming]);

  if (messages.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="text-center max-w-md">
          <div className="text-6xl mb-4">🏈</div>
          <h2 className="text-2xl font-bold text-white mb-2">
            FantasyGrid AI
          </h2>
          <p className="text-slate-400 text-sm mb-6">
            Your elite fantasy football assistant. Ask about lineups, waivers,
            trades, scoring, and more.
          </p>
          <div className="grid grid-cols-2 gap-2 text-left">
            {[
              "Should I start Bijan Robinson or Breece Hall this week?",
              "Who are the top waiver wire pickups?",
              "Is this trade fair: CMC for Tyreek Hill?",
              "Analyze my lineup for full PPR",
            ].map((q) => (
              <div
                key={q}
                className="bg-slate-800/40 border border-slate-700/40 rounded-lg p-3 text-xs text-slate-400 hover:text-lime-400 hover:border-lime-500/30 transition-colors cursor-default"
              >
                💡 {q}
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="flex-1 overflow-y-auto px-4 py-6 space-y-4 scroll-smooth"
    >
      {messages.map((msg) => (
        <MessageBubble key={msg.id} message={msg} />
      ))}

      {/* Streaming indicator at bottom */}
      {isStreaming && (
        <div className="flex items-center gap-2 text-xs text-slate-500 pl-11">
          <span className="flex gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-lime-400 animate-bounce [animation-delay:0ms]" />
            <span className="w-1.5 h-1.5 rounded-full bg-lime-400 animate-bounce [animation-delay:150ms]" />
            <span className="w-1.5 h-1.5 rounded-full bg-lime-400 animate-bounce [animation-delay:300ms]" />
          </span>
          <span>Generating response...</span>
        </div>
      )}

      <div ref={bottomRef} />
    </div>
  );
}
