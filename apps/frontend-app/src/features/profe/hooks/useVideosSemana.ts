"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { apiFetch, formatApiError } from "@/lib/api";
import { mapDocId } from "@/lib/map-doc-id";

export type VideoSemana = {
  id: string;
  titulo: string;
  videoUrl: string;
  activo: boolean;
};

type VideoSemanaApiDoc = {
  _id?: unknown;
  id?: unknown;
  titulo: string;
  videoUrl: string;
  activo?: boolean;
};

function mapVideoFromApi(doc: VideoSemanaApiDoc | null | undefined): VideoSemana | null {
  if (!doc) return null;
  const id = mapDocId(doc);
  if (!id) return null;
  return {
    id,
    titulo: doc.titulo,
    videoUrl: doc.videoUrl,
    activo: doc.activo ?? true,
  };
}

export function useVideosSemana(enabled = true, soloActivos = false) {
  const [videos, setVideos] = useState<VideoSemana[]>([]);
  const [loading, setLoading] = useState(enabled);
  const [error, setError] = useState<string | null>(null);
  const [actionId, setActionId] = useState<string | null>(null);
  const requestIdRef = useRef(0);

  const fetchVideos = useCallback(
    async (signal?: AbortSignal, quiet = false) => {
      const requestId = ++requestIdRef.current;
      if (!enabled) return;
      if (!quiet) {
        setLoading(true);
        setError(null);
      }

      try {
        const query = soloActivos ? "?activos=true" : "";
        const data = await apiFetch<VideoSemanaApiDoc[]>(`/api/videos-semana${query}`, {
          signal,
        });
        if (requestId !== requestIdRef.current) return;

        setVideos(
          data
            .map(mapVideoFromApi)
            .filter((item): item is VideoSemana => item !== null),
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
    },
    [enabled, soloActivos],
  );

  useEffect(() => {
    if (!enabled) {
      requestIdRef.current += 1;
      setLoading(false);
      setVideos([]);
      setError(null);
      setActionId(null);
      return;
    }

    const controller = new AbortController();
    setLoading(true);
    void fetchVideos(controller.signal);
    return () => controller.abort();
  }, [enabled, fetchVideos]);

  const refetch = useCallback(() => {
    void fetchVideos();
  }, [fetchVideos]);

  const createVideo = useCallback(
    async (payload: { titulo: string; videoUrl: string }): Promise<boolean> => {
      setActionId("create");
      setError(null);

      try {
        const created = await apiFetch<VideoSemanaApiDoc>("/api/videos-semana", {
          method: "POST",
          body: JSON.stringify({
            titulo: payload.titulo.trim(),
            videoUrl: payload.videoUrl.trim(),
          }),
        });
        const mapped = mapVideoFromApi(created);
        if (mapped) {
          setVideos((current) => [...current, mapped]);
        } else {
          void fetchVideos();
        }
        return true;
      } catch (err) {
        setError(formatApiError(err));
        return false;
      } finally {
        setActionId(null);
      }
    },
    [fetchVideos],
  );

  const clearError = useCallback(() => setError(null), []);

  return { videos, loading, error, actionId, refetch, createVideo, clearError };
}