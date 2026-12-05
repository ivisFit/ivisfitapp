"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components";
import { usePlaylistsEjercicio, type PlaylistEjercicio } from "@/features/profe/hooks/usePlaylistsEjercicio";
import { useBancoEjercicios, type BancoEjercicio } from "@/features/profe/hooks/useBancoEjercicios";

type EjercicioPlaylistPickerProps = {
  selectedId: string;
  disabled?: boolean;
  autoFocus?: boolean;
  onSelect: (ejercicio: BancoEjercicio) => void;
};

export function EjercicioPlaylistPicker({
  selectedId,
  disabled,
  autoFocus,
  onSelect,
}: EjercicioPlaylistPickerProps) {
  const { playlists, loading: loadingPlaylists } = usePlaylistsEjercicio();
  const { ejercicios, loading: loadingEjercicios } = useBancoEjercicios();
  const [playlistId, setPlaylistId] = useState<string | null>(null);
  const [step, setStep] = useState<"playlist" | "ejercicio">(
    selectedId ? "ejercicio" : "playlist",
  );

  const selectedPlaylist: PlaylistEjercicio | undefined = useMemo(
    () => playlists.find((p) => p.id === playlistId),
    [playlistId, playlists],
  );

  const ejerciciosEnPlaylist = useMemo(() => {
    if (!selectedPlaylist) return [];
    const allowed = new Set(selectedPlaylist.ejercicioIds);
    return ejercicios.filter((ej) => allowed.has(ej.id));
  }, [ejercicios, selectedPlaylist]);

  const selected = ejercicios.find((ej) => ej.id === selectedId);

  if (selected && step === "ejercicio" && !playlistId) {
    return (
      <div className="ejercicio-playlist-picker">
        <button
          type="button"
          className="rutina-builder__exercise-name-btn"
          disabled={disabled}
          onClick={() => {
            setStep("playlist");
            setPlaylistId(null);
          }}
        >
          {selected.nombre}
        </button>
        <p className="field__hint">Para cambiarlo, elegí primero una playlist.</p>
      </div>
    );
  }

  if (step === "playlist" || !playlistId) {
    return (
      <div className="ejercicio-playlist-picker">
        <p className="field__label">Elegí playlist</p>
        {loadingPlaylists ? <p>Cargando playlists…</p> : null}
        <ul className="ejercicio-playlist-picker__list" role="listbox">
          {playlists.map((pl) => (
            <li key={pl.id}>
              <button
                type="button"
                disabled={disabled}
                autoFocus={autoFocus && pl.id === playlists[0]?.id}
                onClick={() => {
                  setPlaylistId(pl.id);
                  setStep("ejercicio");
                }}
              >
                {pl.titulo}
                <span>{pl.ejercicioIds.length} ejercicios</span>
              </button>
            </li>
          ))}
        </ul>
        {playlists.length === 0 && !loadingPlaylists ? (
          <p className="field__hint">Creá playlists en Catálogo → Playlist.</p>
        ) : null}
      </div>
    );
  }

  return (
    <div className="ejercicio-playlist-picker">
      <Button type="button" variant="ghost" disabled={disabled} onClick={() => setStep("playlist")}>
        ← {selectedPlaylist?.titulo}
      </Button>
      {loadingEjercicios ? <p>Cargando ejercicios…</p> : null}
      <ul className="ejercicio-playlist-picker__list" role="listbox">
        {ejerciciosEnPlaylist.map((ej) => (
          <li key={ej.id}>
            <button
              type="button"
              disabled={disabled}
              onClick={() => onSelect(ej)}
            >
              {ej.nombre}
            </button>
          </li>
        ))}
      </ul>
      {ejerciciosEnPlaylist.length === 0 ? (
        <p className="field__hint">Esta playlist no tiene ejercicios todavía.</p>
      ) : null}
    </div>
  );
}