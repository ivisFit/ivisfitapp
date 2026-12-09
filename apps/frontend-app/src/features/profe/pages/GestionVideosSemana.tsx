"use client";

import { FormEvent, useState } from "react";
import { Button, Input } from "@/components";
import { FeedbackModal } from "@/components/FeedbackModal";
import { useVideosSemana } from "@/features/profe/hooks/useVideosSemana";

export function GestionVideosSemana({ embedded = false }: { embedded?: boolean }) {
  const { videos, loading, error, actionId, createVideo, clearError } = useVideosSemana();
  const [titulo, setTitulo] = useState("");
  const [videoUrl, setVideoUrl] = useState("");

  const isCreating = actionId === "create";

  async function handleCreate(event: FormEvent) {
    event.preventDefault();
    if (isCreating) return;

    const ok = await createVideo({ titulo, videoUrl });
    if (!ok) return;

    setTitulo("");
    setVideoUrl("");
  }

  return (
    <section className="catalogo-embedded-page">
      {!embedded ? <h1>Videos de semana</h1> : null}
      <form className="ejercicio-form" onSubmit={(event) => void handleCreate(event)}>
        <Input label="Título" value={titulo} onChange={(e) => setTitulo(e.target.value)} required />
        <Input
          label="URL de YouTube"
          value={videoUrl}
          onChange={(e) => setVideoUrl(e.target.value)}
          required
        />
        <div className="ejercicio-form__actions">
          <Button type="submit" disabled={isCreating}>
            {isCreating ? "Guardando…" : "Guardar video"}
          </Button>
        </div>
      </form>
      {loading ? <p>Cargando…</p> : null}
      <ul>
        {videos.map((video) => (
          <li key={video.id}>
            <strong>{video.titulo}</strong> · {video.activo ? "activo" : "inactivo"}
          </li>
        ))}
      </ul>
      <FeedbackModal message={error} onClose={clearError} />
    </section>
  );
}