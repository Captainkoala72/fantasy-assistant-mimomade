/* ─────────────────────────────────────────────────────────
   ApiKeyModal – shown on first visit when no API key exists
   ───────────────────────────────────────────────────────── */

"use client";

import { useState, type FormEvent } from "react";

interface Props {
  onSave: (key: string) => void;
}

export function ApiKeyModal({ onSave }: Props) {
  const [key, setKey] = useState("");
  const [showKey, setShowKey] = useState(false);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (key.trim()) {
      onSave(key.trim());
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-950/90 backdrop-blur-md z-50 flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-700/50 rounded-2xl p-8 max-w-md w-full shadow-2xl shadow-lime-500/5">
        <div className="text-center mb-6">
          <div className="text-5xl mb-3">🏈</div>
          <h1 className="text-2xl font-bold text-white mb-1">
            FantasyGrid AI
          </h1>
          <p className="text-sm text-slate-400">
            Your elite fantasy football assistant powered by Kimi
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="apiKey"
              className="block text-sm font-medium text-lime-400 mb-2"
            >
              Moonshot AI API Key
            </label>
            <p className="text-xs text-slate-500 mb-3">
              Get your key from{" "}
              <a
                href="https://platform.kimi.ai/console/api-keys"
                target="_blank"
                rel="noopener noreferrer"
                className="text-lime-400 hover:underline"
              >
                platform.kimi.ai
              </a>
              . Your key is stored locally in your browser.
            </p>
            <div className="relative">
              <input
                id="apiKey"
                type={showKey ? "text" : "password"}
                value={key}
                onChange={(e) => setKey(e.target.value)}
                placeholder="sk-..."
                autoFocus
                className="w-full bg-slate-800/60 border border-slate-700/40 rounded-xl px-4 py-3 text-sm text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-lime-500/50 focus:ring-2 focus:ring-lime-500/10 pr-12"
              />
              <button
                type="button"
                onClick={() => setShowKey((p) => !p)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-lime-400 text-sm"
              >
                {showKey ? "🙈" : "👁️"}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={!key.trim()}
            className={`w-full py-3 rounded-xl text-sm font-bold transition-all ${
              key.trim()
                ? "bg-lime-500 text-slate-900 hover:bg-lime-400 shadow-lg shadow-lime-500/20"
                : "bg-slate-800 text-slate-600 cursor-not-allowed"
            }`}
          >
            Launch FantasyGrid →
          </button>
        </form>

        <p className="text-[10px] text-slate-600 text-center mt-4">
          Your API key is stored in localStorage and sent only to the Kimi API
          proxy. It is never transmitted to any other server.
        </p>
      </div>
    </div>
  );
}
