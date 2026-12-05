"use client";

import { useState } from "react";
import { Input } from "@/components";
import { useVideosSemana } from "@/features/profe/hooks/useVideosSemana";

type WeekVideoSourceFieldProps = {
  label: string;
  name: string;
  urlValue: string;
  onUrlChange: (url: string) => void;
};

export function WeekVideoSourceField({
  label,
  name,
  urlValue,
  onUrlChange,
}: WeekVideoSourceFieldProps) {
  const { videos, loading } = useVideosSemana(true, true);
  const [mode, setMode] = useState<"url" | "catalog">("url");

  return (
    <div className="rutina-builder__week-video-field">
      <div className="rutina-builder__week-video-toggle" role="group" aria-label={label}>
        <button
          type="button"
          className={mode === "url" ? "is-selected" : ""}
          aria-pressed={mode === "url"}
          onClick={() => setMode("url")}
        >
          Pegar enlace
        </button>
        <button
          type="button"
          className={mode === "catalog" ? "is-selected" : ""}
          aria-pressed={mode === "catalog"}
          onClick={() => setMode("catalog")}
        >
          Usar video guardado
        </button>
      </div>
      {mode === "url" ? (
        <Input
          label={label}
          name={name}
          type="url"
          placeholder="https://youtube.com/watch?v=..."
          value={urlValue}
          onChange={(event) => onUrlChange(event.target.value)}
        />
      ) : (
        <label className="field">
          <span className="field__label">{label}</span>
          <select
            className="field__input"
            disabled={loading}
            value={videos.find((v) => v.videoUrl === urlValue)?.id ?? ""}
            onChange={(event) => {
              const picked = videos.find((v) => v.id === event.target.value);
              if (picked) onUrlChange(picked.videoUrl);
            }}
          >
            <option value="">Elegí un video…</option>
            {videos.map((video) => (
              <option key={video.id} value={video.id}>
                {video.titulo}
              </option>
            ))}
          </select>
        </label>
      )}
    </div>
  );
}