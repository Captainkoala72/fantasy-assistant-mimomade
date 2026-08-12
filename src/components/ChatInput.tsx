/* ─────────────────────────────────────────────────────────
   ChatInput – message input with image attachments,
   Enter to send, Shift+Enter for newline
   ───────────────────────────────────────────────────────── */

"use client";

import { useState, useCallback, useRef, type KeyboardEvent } from "react";
import TextareaAutosize from "react-textarea-autosize";
import type { ImageAttachment } from "@/types";
import { ImageDropzone } from "./ImageDropzone";

interface Props {
  isStreaming: boolean;
  onSend: (text: string, images: ImageAttachment[]) => void;
  onStop: () => void;
  onAddImages: (files: File[]) => Promise<ImageAttachment[]>;
}

export function ChatInput({
  isStreaming,
  onSend,
  onStop,
  onAddImages,
}: Props) {
  const [text, setText] = useState("");
  const [images, setImages] = useState<ImageAttachment[]>([]);
  const [showImages, setShowImages] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const handleAddImages = useCallback(
    async (files: File[]) => {
      const newImages = await onAddImages(files);
      setImages((prev) => [...prev, ...newImages]);
    },
    [onAddImages],
  );

  const handleRemoveImage = useCallback((id: string) => {
    setImages((prev) => {
      const img = prev.find((i) => i.id === id);
      if (img) URL.revokeObjectURL(img.previewUrl);
      return prev.filter((i) => i.id !== id);
    });
  }, []);

  const handleSend = useCallback(() => {
    if (!text.trim() && images.length === 0) return;
    onSend(text, images);
    setText("");
    setImages([]);
    setShowImages(false);
    textareaRef.current?.focus();
  }, [text, images, onSend]);

  const handleKeyDown = useCallback(
    (e: KeyboardEvent<HTMLTextAreaElement>) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        if (isStreaming) return;
        handleSend();
      }
    },
    [isStreaming, handleSend],
  );

  const canSend = text.trim().length > 0 || images.length > 0;

  return (
    <div className="border-t border-slate-700/50 bg-slate-900/80 backdrop-blur-sm p-4">
      {/* Image dropzone */}
      {showImages && (
        <div className="mb-3">
          <ImageDropzone
            images={images}
            onAdd={handleAddImages}
            onRemove={handleRemoveImage}
          />
        </div>
      )}

      <div className="flex items-end gap-3 max-w-4xl mx-auto">
        {/* Image toggle button */}
        <button
          type="button"
          onClick={() => setShowImages((p) => !p)}
          className={`flex-shrink-0 w-10 h-10 rounded-xl flex items-center justify-center text-lg transition-all ${
            showImages
              ? "bg-lime-500/20 text-lime-400 border border-lime-500/30"
              : "bg-slate-800/60 text-slate-500 border border-slate-700/40 hover:text-lime-400 hover:border-lime-500/30"
          }`}
          title="Attach image"
        >
          📷
        </button>

        {/* Text input */}
        <div className="flex-1 relative">
          <TextareaAutosize
            ref={textareaRef}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask about fantasy football... (Enter to send, Shift+Enter for new line)"
            minRows={1}
            maxRows={6}
            className="w-full resize-none rounded-xl bg-slate-800/60 border border-slate-700/40 px-4 py-3 text-sm text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-lime-500/50 focus:ring-1 focus:ring-lime-500/20 transition-all"
            disabled={false}
          />
          {images.length > 0 && !showImages && (
            <div className="absolute bottom-2 right-2 bg-lime-500/20 text-lime-400 text-[10px] px-2 py-0.5 rounded-full">
              {images.length} image{images.length > 1 ? "s" : ""}
            </div>
          )}
        </div>

        {/* Send / Stop button */}
        {isStreaming ? (
          <button
            type="button"
            onClick={onStop}
            className="flex-shrink-0 w-10 h-10 rounded-xl bg-red-500/20 border border-red-500/30 text-red-400 flex items-center justify-center hover:bg-red-500/30 transition-all"
            title="Stop generation"
          >
            ■
          </button>
        ) : (
          <button
            type="button"
            onClick={handleSend}
            disabled={!canSend}
            className={`flex-shrink-0 w-10 h-10 rounded-xl flex items-center justify-center text-lg transition-all ${
              canSend
                ? "bg-lime-500 text-slate-900 hover:bg-lime-400 shadow-lg shadow-lime-500/20"
                : "bg-slate-800/60 text-slate-600 border border-slate-700/40 cursor-not-allowed"
            }`}
            title="Send message"
          >
            ➤
          </button>
        )}
      </div>
    </div>
  );
}
