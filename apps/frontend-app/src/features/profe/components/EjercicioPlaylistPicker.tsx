"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components";
import { usePlaylistsEjercicio, type PlaylistEjercicio } from "@/features/profe/hooks/usePlaylistsEjercicio";
import { useBancoEjercicios, type BancoEjercicio } from "@/features/profe/hooks/useBancoEjercicios";
import { profeCatalogoPlaylistsRoute } from "@/routes/paths";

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
  const { playlists, loading: loadingPlaylists, refetch } = usePlaylistsEjercicio();
  const { ejercicios, loading: loadingEjercicios } = useBancoEjercicios();
  const [playlistId, setPlaylistId] = useState<string | null>(null);
  const [step, setStep] = useState<"playlist" | "ejercicio">(
    selectedId ? "ejercicio" : "playlist",
  );

  useEffect(() => {
    void refetch();
  }, [refetch]);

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

  const catalogoPlaylistsHref = profeCatalogoPlaylistsRoute();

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
        {loadingPlaylists ? <p className="field__hint">Cargando playlists…</p> : null}
        <ul className="playlist-chip-list ejercicio-playlist-picker__list" role="listbox" aria-label="Playlists">
          {playlists.map((pl) => (
            <li key={pl.id} role="option" aria-selected={false}>
              <button
                type="button"
                className="playlist-chip"
                disabled={disabled}
                autoFocus={autoFocus && pl.id === playlists[0]?.id}
                onClick={() => {
                  setPlaylistId(pl.id);
                  setStep("ejercicio");
                }}
              >
                {pl.titulo}
                <span className="playlist-chip__count">{pl.ejercicioIds.length}</span>
              </button>
            </li>
          ))}
        </ul>
        {playlists.length === 0 && !loadingPlaylists ? (
          <p className="field__hint">
            Todavía no hay playlists.{" "}
            <Link href={catalogoPlaylistsHref} className="auth-link">
              Creá una en Catálogo → Playlists
            </Link>{" "}
            y asignale ejercicios del banco.
          </p>
        ) : null}
      </div>
    );
  }

  return (
    <div className="ejercicio-playlist-picker">
      <Button type="button" variant="ghost" disabled={disabled} onClick={() => setStep("playlist")}>
        ← {selectedPlaylist?.titulo}
      </Button>
      {loadingEjercicios ? <p className="field__hint">Cargando ejercicios…</p> : null}
      <ul className="ejercicio-playlist-picker__list" role="listbox" aria-label="Ejercicios de la playlist">
        {ejerciciosEnPlaylist.map((ej) => (
          <li key={ej.id} role="option" aria-selected={ej.id === selectedId}>
            <button
              type="button"
              className="playlist-picker__option"
              disabled={disabled}
              onClick={() => onSelect(ej)}
            >
              {ej.nombre}
            </button>
          </li>
        ))}
      </ul>
      {ejerciciosEnPlaylist.length === 0 ? (
        <p className="field__hint">
          Esta playlist no tiene ejercicios todavía.{" "}
          <Link href={catalogoPlaylistsHref} className="auth-link">
            Asignálos en Catálogo → Playlists
          </Link>
          .
        </p>
      ) : null}
    </div>
  );
}