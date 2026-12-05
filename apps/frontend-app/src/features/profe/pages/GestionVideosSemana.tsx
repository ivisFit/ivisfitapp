"use client";

import { FormEvent, useState } from "react";
import { Button, Input } from "@/components";
import { useVideosSemana } from "@/features/profe/hooks/useVideosSemana";
import { apiFetch } from "@/lib/api";

export function GestionVideosSemana({ embedded = false }: { embedded?: boolean }) {
  const { videos, loading, refetch } = useVideosSemana();
  const [titulo, setTitulo] = useState("");
  const [videoUrl, setVideoUrl] = useState("");
  const [saving, setSaving] = useState(false);

  async function handleCreate(event: FormEvent) {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      await apiFetch("/api/videos-semana", {
        method: "POST",
        body: JSON.stringify({ titulo: titulo.trim(), videoUrl: videoUrl.trim() }),
      });
      setTitulo("");
      setVideoUrl("");
      await refetch();
    } finally {
      setSaving(false);
    }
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
        <Button type="submit" disabled={saving}>
          Guardar video
        </Button>
      </form>
      {loading ? <p>Cargando…</p> : null}
      <ul>
        {videos.map((video) => (
          <li key={video.id}>
            <strong>{video.titulo}</strong> · {video.activo ? "activo" : "inactivo"}
          </li>
        ))}
      </ul>
    </section>
  );
}