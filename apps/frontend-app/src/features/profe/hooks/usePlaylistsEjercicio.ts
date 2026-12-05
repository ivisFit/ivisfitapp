"use client";

import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";

export type PlaylistEjercicio = {
  id: string;
  titulo: string;
  orden: number;
  ejercicioIds: string[];
};

export function usePlaylistsEjercicio(enabled = true) {
  const [playlists, setPlaylists] = useState<PlaylistEjercicio[]>([]);
  const [loading, setLoading] = useState(enabled);

  const refetch = useCallback(async () => {
    if (!enabled) return;
    setLoading(true);
    try {
      const data = await apiFetch<PlaylistEjercicio[]>("/api/playlists-ejercicio");
      setPlaylists(Array.isArray(data) ? data : []);
    } finally {
      setLoading(false);
    }
  }, [enabled]);

  useEffect(() => {
    void refetch();
  }, [refetch]);

  return { playlists, loading, refetch, setPlaylists };
}