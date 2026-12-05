"use client";

import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";

export type VideoSemana = {
  id: string;
  titulo: string;
  videoUrl: string;
  activo: boolean;
};

export function useVideosSemana(enabled = true, soloActivos = false) {
  const [videos, setVideos] = useState<VideoSemana[]>([]);
  const [loading, setLoading] = useState(enabled);

  const refetch = useCallback(async () => {
    if (!enabled) return;
    setLoading(true);
    try {
      const query = soloActivos ? "?activos=true" : "";
      const data = await apiFetch<VideoSemana[]>(`/api/videos-semana${query}`);
      setVideos(Array.isArray(data) ? data : []);
    } finally {
      setLoading(false);
    }
  }, [enabled, soloActivos]);

  useEffect(() => {
    void refetch();
  }, [refetch]);

  return { videos, loading, refetch };
}