/* ─────────────────────────────────────────────────────────
   FantasyGrid AI – Main Page (Client Component)
   ───────────────────────────────────────────────────────── */

"use client";

import { useState, useCallback, useEffect } from "react";
import type { ModelConfig, ImageAttachment } from "@/types";
import {
  STORAGE_KEYS,
  DEFAULT_MODEL_CONFIG,
  DEFAULT_SYSTEM_PROMPT,
} from "@/config";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { useChat } from "@/hooks/useChat";
import { ApiKeyModal } from "@/components/ApiKeyModal";
import { SettingsPanel } from "@/components/SettingsPanel";
import { ChatThread } from "@/components/ChatThread";
import { ChatInput } from "@/components/ChatInput";

export default function Home() {
  /* ── Persisted state ─────────────────────────────────── */
  const [apiKey, setApiKey] = useLocalStorage<string>(
    STORAGE_KEYS.apiKey,
    "",
  );
  const [systemPrompt, setSystemPrompt] = useLocalStorage<string>(
    STORAGE_KEYS.systemPrompt,
    DEFAULT_SYSTEM_PROMPT,
  );
  const [modelConfig, setModelConfig] = useLocalStorage<ModelConfig>(
    STORAGE_KEYS.modelConfig,
    DEFAULT_MODEL_CONFIG,
  );

  /* ── UI state ────────────────────────────────────────── */
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  /* ── Chat hook ───────────────────────────────────────── */
  const {
    messages,
    isStreaming,
    error,
    setError,
    sendMessage,
    clearChat,
    stopGeneration,
    processImages,
  } = useChat();

  useEffect(() => {
    setMounted(true);
  }, []);

  /* ── Handlers ────────────────────────────────────────── */
  const handleSend = useCallback(
    (text: string, images: ImageAttachment[]) => {
      void sendMessage(text, images, apiKey, systemPrompt, modelConfig);
    },
    [sendMessage, apiKey, systemPrompt, modelConfig],
  );

  const handleAddImages = useCallback(
    (files: File[]): Promise<ImageAttachment[]> => {
      return processImages(files);
    },
    [processImages],
  );

  /* ── Don't render until hydrated ─────────────────────── */
  if (!mounted) {
    return (
      <div className="h-screen bg-slate-950 flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-lime-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  /* ── Show API key modal if no key ────────────────────── */
  if (!apiKey) {
    return <ApiKeyModal onSave={setApiKey} />;
  }

  return (
    <div className="h-screen flex flex-col bg-slate-950 text-slate-200 overflow-hidden">
      {/* ── Header ──────────────────────────────────────── */}
      <header className="flex-shrink-0 flex items-center justify-between px-4 py-3 border-b border-slate-800/60 bg-slate-900/80 backdrop-blur-sm">
        <div className="flex items-center gap-3">
          <span className="text-2xl">🏈</span>
          <div>
            <h1 className="text-base font-bold text-white leading-tight">
              FantasyGrid AI
            </h1>
            <p className="text-[10px] text-slate-500">
              {modelConfig.modelId} · {modelConfig.reasoningEffort} reasoning
              {modelConfig.enableWebSearch ? " · 🔍 web search" : ""}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Clear chat */}
          {messages.length > 0 && (
            <button
              onClick={clearChat}
              className="px-3 py-1.5 rounded-lg bg-slate-800/60 border border-slate-700/40 text-xs text-slate-400 hover:text-red-400 hover:border-red-500/30 transition-colors"
              title="Clear conversation"
            >
              🗑️ Clear
            </button>
          )}

          {/* Settings */}
          <button
            onClick={() => setSettingsOpen(true)}
            className="px-3 py-1.5 rounded-lg bg-slate-800/60 border border-slate-700/40 text-xs text-slate-400 hover:text-lime-400 hover:border-lime-500/30 transition-colors"
            title="Settings"
          >
            ⚙️ Settings
          </button>
        </div>
      </header>

      {/* ── Error banner ────────────────────────────────── */}
      {error && (
        <div className="flex-shrink-0 bg-red-900/30 border-b border-red-500/20 px-4 py-2 flex items-center justify-between">
          <p className="text-xs text-red-300">⚠ {error}</p>
          <button
            onClick={() => setError(null)}
            className="text-red-400 hover:text-red-300 text-xs"
          >
            ✕
          </button>
        </div>
      )}

      {/* ── Chat thread ─────────────────────────────────── */}
      <ChatThread messages={messages} isStreaming={isStreaming} />

      {/* ── Input ───────────────────────────────────────── */}
      <ChatInput
        isStreaming={isStreaming}
        onSend={handleSend}
        onStop={stopGeneration}
        onAddImages={handleAddImages}
      />

      {/* ── Settings panel ──────────────────────────────── */}
      <SettingsPanel
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        apiKey={apiKey}
        onApiKeyChange={setApiKey}
        systemPrompt={systemPrompt}
        onSystemPromptChange={setSystemPrompt}
        modelConfig={modelConfig}
        onModelConfigChange={setModelConfig}
      />
    </div>
  );
}
