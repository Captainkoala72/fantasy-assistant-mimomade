/* ─────────────────────────────────────────────────────────
   ImageDropzone – drag-and-drop / file-picker for images
   ───────────────────────────────────────────────────────── */

"use client";

import { useCallback, useRef, type DragEvent } from "react";
import type { ImageAttachment } from "@/types";

interface Props {
  images: ImageAttachment[];
  onAdd: (files: File[]) => Promise<void>;
  onRemove: (id: string) => void;
}

export function ImageDropzone({ images, onAdd, onRemove }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleDrop = useCallback(
    (e: DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.stopPropagation();
      const files = Array.from(e.dataTransfer.files).filter((f) =>
        f.type.startsWith("image/"),
      );
      if (files.length > 0) void onAdd(files);
    },
    [onAdd],
  );

  const handleDragOver = useCallback((e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
  }, []);

  const handleFileInput = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = Array.from(e.target.files ?? []);
      if (files.length > 0) void onAdd(files);
      // Reset so the same file can be re-selected
      if (inputRef.current) inputRef.current.value = "";
    },
    [onAdd],
  );

  return (
    <div className="space-y-2">
      {/* Thumbnails */}
      {images.length > 0 && (
        <div className="flex gap-2 flex-wrap">
          {images.map((img) => (
            <div
              key={img.id}
              className="relative group rounded-lg overflow-hidden border border-slate-700/50 w-16 h-16 flex-shrink-0"
            >
              <img
                src={img.previewUrl}
                alt={img.name}
                className="w-full h-full object-cover"
              />
              <button
                type="button"
                onClick={() => onRemove(img.id)}
                className="absolute inset-0 bg-red-900/70 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-xs font-bold"
                title="Remove image"
              >
                ✕
              </button>
              <div className="absolute bottom-0 left-0 right-0 bg-black/60 text-[9px] text-slate-300 px-1 truncate">
                {img.name}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Drop zone / trigger */}
      <div
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onClick={() => inputRef.current?.click()}
        className="border-2 border-dashed border-slate-700/50 hover:border-lime-500/40 rounded-lg p-2 text-center cursor-pointer transition-colors"
      >
        <p className="text-xs text-slate-500">
          📷 Drag images here or{" "}
          <span className="text-lime-400 underline">browse</span>
        </p>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        multiple
        className="hidden"
        onChange={handleFileInput}
      />
    </div>
  );
}
