/* ─────────────────────────────────────────────────────────
   SettingsPanel – slide-out panel for API key, model config,
   system prompt, and web search toggle
   ───────────────────────────────────────────────────────── */

"use client";

import { useState, useEffect, type ChangeEvent } from "react";
import type { ModelConfig, ReasoningEffort } from "@/types";
import {
  DEFAULT_SYSTEM_PROMPT,
  reasoningEffortLabel,
} from "@/config";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  apiKey: string;
  onApiKeyChange: (key: string) => void;
  systemPrompt: string;
  onSystemPromptChange: (prompt: string) => void;
  modelConfig: ModelConfig;
  onModelConfigChange: (config: ModelConfig) => void;
}

export function SettingsPanel({
  isOpen,
  onClose,
  apiKey,
  onApiKeyChange,
  systemPrompt,
  onSystemPromptChange,
  modelConfig,
  onModelConfigChange,
}: Props) {
  const [editingKey, setEditingKey] = useState(apiKey);
  const [showKey, setShowKey] = useState(false);
  const [editingPrompt, setEditingPrompt] = useState(systemPrompt);

  useEffect(() => {
    setEditingKey(apiKey);
  }, [apiKey]);

  useEffect(() => {
    setEditingPrompt(systemPrompt);
  }, [systemPrompt]);

  const handleSaveKey = () => {
    onApiKeyChange(editingKey.trim());
  };

  const handleSavePrompt = () => {
    onSystemPromptChange(editingPrompt);
  };

  const handleResetPrompt = () => {
    setEditingPrompt(DEFAULT_SYSTEM_PROMPT);
    onSystemPromptChange(DEFAULT_SYSTEM_PROMPT);
  };

  const handleReasoningChange = (e: ChangeEvent<HTMLSelectElement>) => {
    onModelConfigChange({
      ...modelConfig,
      reasoningEffort: e.target.value as ReasoningEffort,
    });
  };

  const handleWebSearchToggle = () => {
    onModelConfigChange({
      ...modelConfig,
      enableWebSearch: !modelConfig.enableWebSearch,
    });
  };

  if (!isOpen) return null;

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40"
        onClick={onClose}
      />

      {/* Panel */}
      <div className="fixed right-0 top-0 bottom-0 w-full max-w-lg bg-slate-900 border-l border-slate-700/50 z-50 overflow-y-auto">
        <div className="p-6 space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              ⚙️ Settings
            </h2>
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white flex items-center justify-center transition-colors"
            >
              ✕
            </button>
          </div>

          {/* API Key */}
          <section className="space-y-3">
            <h3 className="text-sm font-semibold text-lime-400 uppercase tracking-wider">
              🔑 API Key
            </h3>
            <p className="text-xs text-slate-500">
              Your Moonshot AI API key. Stored locally in your browser and sent
              only to the Kimi API proxy.
            </p>
            <div className="flex gap-2">
              <div className="flex-1 relative">
                <input
                  type={showKey ? "text" : "password"}
                  value={editingKey}
                  onChange={(e) => setEditingKey(e.target.value)}
                  placeholder="sk-..."
                  className="w-full bg-slate-800/60 border border-slate-700/40 rounded-lg px-3 py-2 text-sm text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-lime-500/50 pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowKey((p) => !p)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-500 hover:text-lime-400 text-xs"
                >
                  {showKey ? "🙈" : "👁️"}
                </button>
              </div>
              <button
                onClick={handleSaveKey}
                className="px-4 py-2 bg-lime-500 text-slate-900 rounded-lg text-sm font-semibold hover:bg-lime-400 transition-colors"
              >
                Save
              </button>
            </div>
            {apiKey && (
              <p className="text-xs text-lime-400/70">
                ✓ Key saved ({apiKey.slice(0, 8)}...{apiKey.slice(-4)})
              </p>
            )}
          </section>

          {/* Model & Reasoning */}
          <section className="space-y-3">
            <h3 className="text-sm font-semibold text-lime-400 uppercase tracking-wider">
              🧠 Model Configuration
            </h3>

            <div>
              <label className="block text-xs text-slate-400 mb-1">
                Model ID
              </label>
              <input
                type="text"
                value={modelConfig.modelId}
                onChange={(e) =>
                  onModelConfigChange({
                    ...modelConfig,
                    modelId: e.target.value as ModelConfig["modelId"],
                  })
                }
                className="w-full bg-slate-800/60 border border-slate-700/40 rounded-lg px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-lime-500/50"
              />
              <p className="text-[10px] text-slate-600 mt-1">
                Default: kimi-k3. Change to kimi-k2.6 or kimi-k2.7-code if
                needed.
              </p>
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1">
                Reasoning Effort
              </label>
              <select
                value={modelConfig.reasoningEffort}
                onChange={handleReasoningChange}
                className="w-full bg-slate-800/60 border border-slate-700/40 rounded-lg px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-lime-500/50 appearance-none"
              >
                {(["low", "high", "max"] as ReasoningEffort[]).map((effort) => (
                  <option key={effort} value={effort}>
                    {reasoningEffortLabel(effort)}
                  </option>
                ))}
              </select>
              <p className="text-[10px] text-slate-600 mt-1">
                Higher effort = deeper analysis but slower responses and more
                tokens.
              </p>
            </div>

            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-300">Web Search</p>
                <p className="text-[10px] text-slate-600">
                  Enable Kimi&apos;s built-in $web_search tool for live data
                </p>
              </div>
              <button
                onClick={handleWebSearchToggle}
                className={`relative w-12 h-6 rounded-full transition-colors ${
                  modelConfig.enableWebSearch
                    ? "bg-lime-500"
                    : "bg-slate-700"
                }`}
              >
                <span
                  className={`absolute top-0.5 w-5 h-5 rounded-full bg-white transition-transform ${
                    modelConfig.enableWebSearch
                      ? "translate-x-6"
                      : "translate-x-0.5"
                  }`}
                />
              </button>
            </div>
          </section>

          {/* System Prompt */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-lime-400 uppercase tracking-wider">
                📝 System Prompt
              </h3>
              <button
                onClick={handleResetPrompt}
                className="text-[10px] text-slate-500 hover:text-lime-400 transition-colors"
              >
                Reset to default
              </button>
            </div>
            <textarea
              value={editingPrompt}
              onChange={(e) => setEditingPrompt(e.target.value)}
              rows={12}
              className="w-full bg-slate-800/60 border border-slate-700/40 rounded-lg px-3 py-2 text-xs text-slate-300 font-mono focus:outline-none focus:border-lime-500/50 resize-y"
            />
            <button
              onClick={handleSavePrompt}
              className="px-4 py-2 bg-lime-500 text-slate-900 rounded-lg text-sm font-semibold hover:bg-lime-400 transition-colors"
            >
              Save Prompt
            </button>
          </section>

          {/* Info footer */}
          <section className="bg-slate-800/40 rounded-lg p-4 border border-slate-700/30">
            <h4 className="text-xs font-semibold text-slate-400 mb-2">
              ℹ️ About
            </h4>
            <ul className="text-[11px] text-slate-500 space-y-1">
              <li>
                • API key is stored in localStorage and never leaves your
                browser except to the Kimi proxy.
              </li>
              <li>
                • Web search uses Kimi&apos;s built-in{" "}
                <code className="text-lime-400">$web_search</code> tool (server-side).
              </li>
              <li>
                • K3 always reasons; effort controls depth (low/high/max).
              </li>
              <li>
                • Images are sent as base64 data URLs in the messages.
              </li>
            </ul>
          </section>
        </div>
      </div>
    </>
  );
}
