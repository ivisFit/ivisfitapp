"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { Trash2 } from "lucide-react";
import { Button, Input } from "@/components";
import { useAppDialog } from "@/components/AppDialogProvider";
import { FeedbackModal } from "@/components/FeedbackModal";
import { IvisContentLoader } from "@/components/IvisContentLoader";
import { usePlaylistsEjercicio } from "@/features/profe/hooks/usePlaylistsEjercicio";
import { useBancoEjercicios } from "@/features/profe/hooks/useBancoEjercicios";
import {
  profeCatalogoPlaylistRoute,
  profeCatalogoPlaylistsRoute,
} from "@/routes/paths";

function ejercicioIdsEqual(a: string[], b: string[]) {
  if (a.length !== b.length) return false;
  const setB = new Set(b);
  return a.every((id) => setB.has(id));
}

function PlaylistEjerciciosChecklist({
  selectedIds,
  ejercicios,
  ejerciciosEnBanco,
  busqueda,
  disabled,
  onToggle,
}: {
  selectedIds: string[];
  ejercicios: { id: string; nombre: string }[];
  ejerciciosEnBanco: number;
  busqueda: string;
  disabled?: boolean;
  onToggle: (ejercicioId: string) => void;
}) {
  if (ejerciciosEnBanco === 0) {
    return (
      <p className="field__hint">
        No hay ejercicios en el banco. Creálos en la pestaña Ejercicios del catálogo.
      </p>
    );
  }

  if (ejercicios.length === 0) {
    return (
      <p className="alumnas-panel__status">
        {busqueda.trim()
          ? "Ningún ejercicio coincide con la búsqueda."
          : "No hay ejercicios para mostrar."}
      </p>
    );
  }

  return (
    <ul className="playlist-checklist ejercicio-form__playlists">
      {ejercicios.map((ej) => (
        <li key={ej.id} className="playlist-checklist__row">
          <label>
            <input
              type="checkbox"
              disabled={disabled}
              checked={selectedIds.includes(ej.id)}
              onChange={() => onToggle(ej.id)}
            />
            <span>{ej.nombre}</span>
          </label>
        </li>
      ))}
    </ul>
  );
}

export function GestionPlaylists({
  embedded = false,
  playlistId = null,
}: {
  embedded?: boolean;
  playlistId?: string | null;
}) {
  const router = useRouter();
  const dialog = useAppDialog();
  const {
    playlists,
    loading,
    error,
    actionId,
    createPlaylist,
    setPlaylistEjercicios,
    deletePlaylist,
    clearError,
  } = usePlaylistsEjercicio();
  const { ejercicios } = useBancoEjercicios();
  const [titulo, setTitulo] = useState("");
  const [busquedaEjercicios, setBusquedaEjercicios] = useState("");
  const [draftEjercicioIds, setDraftEjercicioIds] = useState<string[]>([]);
  const [saveSuccess, setSaveSuccess] = useState(false);

  const ejerciciosFiltrados = useMemo(() => {
    const q = busquedaEjercicios.trim().toLowerCase();
    if (!q) return ejercicios;
    return ejercicios.filter(
      (ejercicio) =>
        ejercicio.nombre.toLowerCase().includes(q) ||
        (ejercicio.descripcion ?? "").toLowerCase().includes(q),
    );
  }, [ejercicios, busquedaEjercicios]);

  const isDetailView = Boolean(playlistId);
  const selected = playlistId ? playlists.find((p) => p.id === playlistId) : undefined;
  const playlistNotFound = Boolean(playlistId && !loading && !selected);
  const isCreating = actionId === "create";
  const isSavingPlaylist = Boolean(selected && actionId === selected.id);
  const hasUnsavedChanges = Boolean(
    selected && !ejercicioIdsEqual(draftEjercicioIds, selected.ejercicioIds),
  );
  const tituloTrimmed = titulo.trim();

  useEffect(() => {
    if (!selected) return;
    setDraftEjercicioIds(selected.ejercicioIds);
    setSaveSuccess(false);
  }, [selected?.id, selected?.ejercicioIds]);

  async function handleCreate(event: FormEvent) {
    event.preventDefault();
    if (isCreating) return;

    if (!tituloTrimmed) {
      return;
    }

    const created = await createPlaylist(tituloTrimmed);
    if (!created) return;

    setTitulo("");
    router.push(profeCatalogoPlaylistRoute(created.id));
  }

  function toggleDraftEjercicio(ejercicioId: string) {
    if (isSavingPlaylist) return;
    setDraftEjercicioIds((current) => {
      const has = current.includes(ejercicioId);
      return has
        ? current.filter((id) => id !== ejercicioId)
        : [...current, ejercicioId];
    });
    setSaveSuccess(false);
  }

  async function handleConfirmPlaylist() {
    if (!selected || isSavingPlaylist || !hasUnsavedChanges) return;

    const ok = await setPlaylistEjercicios(selected.id, draftEjercicioIds);
    if (ok) {
      setSaveSuccess(true);
    }
  }

  async function handleDeletePlaylist(playlist: { id: string; titulo: string }) {
    const confirmed = await dialog.confirm({
      title: "Eliminar playlist",
      message: `¿Eliminar la playlist «${playlist.titulo}»? Los ejercicios del banco no se borran.`,
      tone: "danger",
      confirmLabel: "Eliminar",
    });

    if (!confirmed) return;

    const ok = await deletePlaylist(playlist.id);
    if (!ok) return;

    if (playlistId === playlist.id) {
      router.replace(profeCatalogoPlaylistsRoute());
    }
  }

  if (isDetailView) {
    return (
      <>
        <p className="page__back">
          <Link href={profeCatalogoPlaylistsRoute()}>← Playlists</Link>
        </p>

        {loading ? (
          <div aria-busy="true" aria-label="Cargando playlist">
            <IvisContentLoader variant="section" label="Cargando playlist" />
          </div>
        ) : null}

        {!loading && playlistNotFound ? (
          <p className="alumnas-panel__status">
            No encontramos esa playlist.{" "}
            <Link href={profeCatalogoPlaylistsRoute()} className="auth-link">
              Ver todas las playlists
            </Link>
          </p>
        ) : null}

        {!loading && selected ? (
          <section className="ejercicios-list-card gestion-playlists gestion-playlists--detail">
            <div className="ejercicios-list-card__header">
              <h2>{selected.titulo}</h2>
              <span>
                {draftEjercicioIds.length}{" "}
                {draftEjercicioIds.length === 1 ? "ejercicio" : "ejercicios"}
              </span>
            </div>
            <div className="gestion-playlists__detail-intro">
              <p className="field__hint gestion-playlists__detail-lead">
                Marcá los ejercicios del banco que querés incluir en esta playlist al armar rutinas.
              </p>
              <div className="gestion-playlists__search">
                <Input
                  label="Buscar ejercicio"
                  name="busquedaPlaylistEjercicios"
                  placeholder="Buscar por nombre..."
                  value={busquedaEjercicios}
                  onChange={(event) => setBusquedaEjercicios(event.target.value)}
                />
              </div>
            </div>
            {draftEjercicioIds.length === 0 ? (
              <p className="gestion-playlists__empty-banner" role="status">
                Todavía no hay ejercicios asignados. Marcá al menos uno del banco abajo.
              </p>
            ) : null}
            <PlaylistEjerciciosChecklist
              selectedIds={draftEjercicioIds}
              ejercicios={ejerciciosFiltrados}
              ejerciciosEnBanco={ejercicios.length}
              busqueda={busquedaEjercicios}
              disabled={isSavingPlaylist}
              onToggle={toggleDraftEjercicio}
            />
            <div className="gestion-playlists__detail-footer">
              {saveSuccess && !hasUnsavedChanges ? (
                <p className="gestion-playlists__save-hint" role="status">
                  Cambios guardados.
                </p>
              ) : hasUnsavedChanges ? (
                <p className="field__hint gestion-playlists__save-hint">
                  Tenés cambios sin guardar.
                </p>
              ) : null}
              <Button
                type="button"
                disabled={!hasUnsavedChanges || isSavingPlaylist}
                onClick={() => void handleConfirmPlaylist()}
              >
                {isSavingPlaylist ? "Guardando…" : "Confirmar"}
              </Button>
            </div>
          </section>
        ) : null}

        <FeedbackModal message={error} onClose={clearError} />
      </>
    );
  }

  return (
    <>
      {!embedded ? (
        <div className="page__actions">
          <div>
            <h1>Playlists de ejercicios</h1>
            <p>
              Agrupá ejercicios del banco para elegirlos más rápido al armar rutinas.
            </p>
          </div>
        </div>
      ) : null}

      <section className="ejercicio-form-card">
        <h2>Nueva playlist</h2>
        <form className="ejercicio-form" onSubmit={(event) => void handleCreate(event)}>
          <Input
            label="Nombre"
            name="playlist-titulo"
            placeholder="Ej. Tren inferior"
            value={titulo}
            required
            onChange={(e) => setTitulo(e.target.value)}
          />
          <div className="ejercicio-form__actions">
            <Button type="submit" disabled={isCreating || !tituloTrimmed}>
              {isCreating ? "Creando…" : "Crear playlist"}
            </Button>
          </div>
        </form>
      </section>

      <section className="ejercicios-list-card gestion-playlists">
        <div className="ejercicios-list-card__header">
          <h2>Tus playlists</h2>
          <span>{playlists.length} en total</span>
        </div>

        {loading ? (
          <div aria-busy="true" aria-label="Cargando playlists">
            <IvisContentLoader variant="section" label="Cargando playlists" />
          </div>
        ) : null}

        {!loading && playlists.length === 0 ? (
          <p className="alumnas-panel__status">
            Todavía no tenés playlists. Creá una arriba y asignale ejercicios para armar rutinas.
          </p>
        ) : null}

        {!loading && playlists.length > 0 ? (
          <>
            <ul className="playlist-catalog-list" role="list">
              {playlists.map((pl) => {
                const isDeleting = actionId === pl.id;
                return (
                  <li key={pl.id} className="playlist-catalog-list__item">
                    <Link
                      href={profeCatalogoPlaylistRoute(pl.id)}
                      className="playlist-catalog-row"
                      aria-disabled={isDeleting ? true : undefined}
                      tabIndex={isDeleting ? -1 : undefined}
                    >
                      <span className="playlist-catalog-row__title">{pl.titulo}</span>
                      <span className="playlist-catalog-row__count">
                        {pl.ejercicioIds.length}{" "}
                        {pl.ejercicioIds.length === 1 ? "ejercicio" : "ejercicios"}
                      </span>
                    </Link>
                    <button
                      type="button"
                      className="playlist-catalog-row__delete"
                      disabled={isDeleting}
                      aria-label={`Eliminar playlist ${pl.titulo}`}
                      onClick={() => void handleDeletePlaylist(pl)}
                    >
                      <Trash2 size={18} aria-hidden="true" />
                    </button>
                  </li>
                );
              })}
            </ul>
            <p className="field__hint gestion-playlists__pick-hint">
              Elegí una playlist para asignar ejercicios del banco.
            </p>
          </>
        ) : null}
      </section>

      <FeedbackModal message={error} onClose={clearError} />
    </>
  );
}