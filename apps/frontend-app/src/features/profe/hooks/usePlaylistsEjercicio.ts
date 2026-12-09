"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError, apiFetch, formatApiError } from "@/lib/api";
import { mapDocId } from "@/lib/map-doc-id";

export type PlaylistEjercicio = {
  id: string;
  titulo: string;
  orden: number;
  ejercicioIds: string[];
};

type PlaylistApiDoc = {
  _id?: unknown;
  id?: unknown;
  titulo: string;
  orden?: number;
  ejercicioIds?: unknown[];
};

function mapPlaylistFromApi(doc: PlaylistApiDoc | null | undefined): PlaylistEjercicio | null {
  if (!doc) return null;
  const id = mapDocId(doc);
  if (!id) return null;
  return {
    id,
    titulo: doc.titulo,
    orden: doc.orden ?? 0,
    ejercicioIds: (doc.ejercicioIds ?? []).map((ejId) => String(ejId)),
  };
}

function sortPlaylists(items: PlaylistEjercicio[]) {
  return [...items].sort((a, b) => {
    if (a.orden !== b.orden) return a.orden - b.orden;
    return a.titulo.localeCompare(b.titulo, "es");
  });
}

async function deletePlaylistOnServer(playlistId: string) {
  const attempts: Array<() => Promise<void>> = [
    () =>
      apiFetch<void>("/api/playlists-ejercicio/eliminar", {
        method: "POST",
        body: JSON.stringify({ id: playlistId }),
      }),
    () =>
      apiFetch<void>(`/api/playlists-ejercicio/${playlistId}`, {
        method: "DELETE",
      }),
    () =>
      apiFetch<void>(`/api/playlists-ejercicio/${playlistId}/eliminar`, {
        method: "POST",
      }),
  ];

  let lastError: unknown;
  for (const attempt of attempts) {
    try {
      await attempt();
      return;
    } catch (err) {
      lastError = err;
      if (
        err instanceof ApiError &&
        (err.status === 404 || err.status === 405)
      ) {
        continue;
      }
      throw err;
    }
  }

  throw lastError;
}

export function usePlaylistsEjercicio(enabled = true) {
  const [playlists, setPlaylists] = useState<PlaylistEjercicio[]>([]);
  const [loading, setLoading] = useState(enabled);
  const [error, setError] = useState<string | null>(null);
  const [actionId, setActionId] = useState<string | null>(null);
  const requestIdRef = useRef(0);

  const fetchPlaylists = useCallback(async (signal?: AbortSignal, quiet = false) => {
    const requestId = ++requestIdRef.current;
    if (!enabled) return;
    if (!quiet) {
      setLoading(true);
      setError(null);
    }

    try {
      const data = await apiFetch<PlaylistApiDoc[]>("/api/playlists-ejercicio", { signal });
      if (requestId !== requestIdRef.current) return;

      setPlaylists(
        sortPlaylists(
          data
            .map(mapPlaylistFromApi)
            .filter((item): item is PlaylistEjercicio => item !== null),
        ),
      );
    } catch (err) {
      if (requestId !== requestIdRef.current) return;
      if (err instanceof Error && err.name === "AbortError") return;
      setError(formatApiError(err));
    } finally {
      if (requestId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }, [enabled]);

  useEffect(() => {
    if (!enabled) {
      requestIdRef.current += 1;
      setLoading(false);
      setPlaylists([]);
      setError(null);
      setActionId(null);
      return;
    }

    const controller = new AbortController();
    setLoading(true);
    void fetchPlaylists(controller.signal);
    return () => controller.abort();
  }, [enabled, fetchPlaylists]);

  const refetch = useCallback(() => {
    void fetchPlaylists();
  }, [fetchPlaylists]);

  const createPlaylist = useCallback(
    async (titulo: string): Promise<PlaylistEjercicio | null> => {
      const trimmed = titulo.trim();
      if (!trimmed) {
        setError("Escribí un nombre para la playlist.");
        return null;
      }

      setActionId("create");
      setError(null);

      try {
        const created = await apiFetch<PlaylistApiDoc>("/api/playlists-ejercicio", {
          method: "POST",
          body: JSON.stringify({ titulo: trimmed }),
        });
        const mapped = mapPlaylistFromApi(created);
        if (mapped) {
          setPlaylists((current) => sortPlaylists([...current, mapped]));
          return mapped;
        }
        void fetchPlaylists();
        return null;
      } catch (err) {
        setError(formatApiError(err));
        return null;
      } finally {
        setActionId(null);
      }
    },
    [fetchPlaylists],
  );

  const setPlaylistEjercicios = useCallback(
    async (playlistId: string, ejercicioIds: string[]): Promise<boolean> => {
      setActionId(playlistId);
      setError(null);

      try {
        const updated = await apiFetch<PlaylistApiDoc>(
          `/api/playlists-ejercicio/${playlistId}/ejercicios`,
          {
            method: "PATCH",
            body: JSON.stringify({ ejercicioIds }),
          },
        );
        const mapped = mapPlaylistFromApi(updated);
        if (mapped) {
          setPlaylists((current) =>
            sortPlaylists(
              current.map((pl) => (pl.id === playlistId ? mapped : pl)),
            ),
          );
        } else {
          void fetchPlaylists();
        }
        return true;
      } catch (err) {
        setError(formatApiError(err));
        return false;
      } finally {
        setActionId(null);
      }
    },
    [fetchPlaylists],
  );

  const deletePlaylist = useCallback(async (playlistId: string): Promise<boolean> => {
    setActionId(playlistId);
    setError(null);

    try {
      await deletePlaylistOnServer(playlistId);
      setPlaylists((current) => current.filter((pl) => pl.id !== playlistId));
      return true;
    } catch (err) {
      setError(formatApiError(err));
      return false;
    } finally {
      setActionId(null);
    }
  }, []);

  const clearError = useCallback(() => setError(null), []);

  return {
    playlists,
    loading,
    error,
    actionId,
    refetch,
    setPlaylists,
    createPlaylist,
    setPlaylistEjercicios,
    deletePlaylist,
    clearError,
  };
}