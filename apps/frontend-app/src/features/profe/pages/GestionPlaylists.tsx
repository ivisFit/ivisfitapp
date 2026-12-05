"use client";

import { FormEvent, useState } from "react";
import { Button, Input } from "@/components";
import { usePlaylistsEjercicio } from "@/features/profe/hooks/usePlaylistsEjercicio";
import { useBancoEjercicios } from "@/features/profe/hooks/useBancoEjercicios";
import { apiFetch } from "@/lib/api";

export function GestionPlaylists({ embedded = false }: { embedded?: boolean }) {
  const { playlists, loading, refetch } = usePlaylistsEjercicio();
  const { ejercicios } = useBancoEjercicios();
  const [titulo, setTitulo] = useState("");
  const [selectedPlaylistId, setSelectedPlaylistId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const selected = playlists.find((p) => p.id === selectedPlaylistId);

  async function handleCreate(event: FormEvent) {
    event.preventDefault();
    if (saving || !titulo.trim()) return;
    setSaving(true);
    try {
      await apiFetch("/api/playlists-ejercicio", {
        method: "POST",
        body: JSON.stringify({ titulo: titulo.trim() }),
      });
      setTitulo("");
      await refetch();
    } finally {
      setSaving(false);
    }
  }

  async function toggleEjercicio(ejercicioId: string) {
    if (!selected) return;
    const has = selected.ejercicioIds.includes(ejercicioId);
    const nextIds = has
      ? selected.ejercicioIds.filter((id) => id !== ejercicioId)
      : [...selected.ejercicioIds, ejercicioId];
    await apiFetch(`/api/playlists-ejercicio/${selected.id}/ejercicios`, {
      method: "PATCH",
      body: JSON.stringify({ ejercicioIds: nextIds }),
    });
    await refetch();
  }

  return (
    <section className="catalogo-embedded-page">
      {!embedded ? <h1>Playlists de ejercicios</h1> : null}
      <form className="ejercicio-form" onSubmit={(event) => void handleCreate(event)}>
        <Input
          label="Nueva playlist"
          placeholder="Ej. Tren inferior"
          value={titulo}
          onChange={(e) => setTitulo(e.target.value)}
        />
        <Button type="submit" disabled={saving}>
          Crear playlist
        </Button>
      </form>
      {loading ? <p>Cargando…</p> : null}
      <ul className="gestion-playlists__list">
        {playlists.map((pl) => (
          <li key={pl.id}>
            <button type="button" onClick={() => setSelectedPlaylistId(pl.id)}>
              {pl.titulo} ({pl.ejercicioIds.length})
            </button>
          </li>
        ))}
      </ul>
      {selected ? (
        <div className="gestion-playlists__detail">
          <h3>{selected.titulo}</h3>
          <ul>
            {ejercicios.map((ej) => (
              <li key={ej.id}>
                <label>
                  <input
                    type="checkbox"
                    checked={selected.ejercicioIds.includes(ej.id)}
                    onChange={() => void toggleEjercicio(ej.id)}
                  />
                  {ej.nombre}
                </label>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}