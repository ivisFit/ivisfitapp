"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components";
import { apiFetch } from "@/lib/api";
import type { UpsertRutinaProgresoPayload } from "@/features/alumna/types/rutina-progreso";

type ReemplazoEjercicio = {
  id: string;
  nombre: string;
  videoUrl: string;
  descripcion: string;
};

type ReemplazosResponse = {
  grupos: Array<{
    playlistTitulo: string;
    ejercicios: ReemplazoEjercicio[];
  }>;
};

type SustitucionEjercicioFlowProps = {
  slotEjercicioId: string;
  slotEjercicioNombre: string;
  rutinaId: string;
  dateKey: string;
  numeroSemana: number;
  nombreDia: string;
  ejerciciosCompletados: string[];
  ejercicioReemplazos?: Record<string, string>;
  diaCompletado: boolean;
  diaOmitido?: boolean;
  upsertProgreso: (payload: UpsertRutinaProgresoPayload) => Promise<unknown>;
  onApplied?: (reemplazo: ReemplazoEjercicio) => void;
};

export function SustitucionEjercicioFlow({
  slotEjercicioId,
  slotEjercicioNombre,
  rutinaId,
  dateKey,
  numeroSemana,
  nombreDia,
  ejerciciosCompletados,
  ejercicioReemplazos,
  diaCompletado,
  diaOmitido,
  upsertProgreso,
  onApplied,
}: SustitucionEjercicioFlowProps) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [grupos, setGrupos] = useState<ReemplazosResponse["grupos"]>([]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    void apiFetch<ReemplazosResponse>(
      `/api/ejercicios/${slotEjercicioId}/reemplazos-playlist`,
    )
      .then((data) => {
        if (!cancelled) setGrupos(data.grupos ?? []);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "No se pudieron cargar reemplazos");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, slotEjercicioId]);

  async function confirmar(reemplazo: ReemplazoEjercicio) {
    const nextReemplazos = {
      ...(ejercicioReemplazos ?? {}),
      [slotEjercicioId]: reemplazo.id,
    };
    await upsertProgreso({
      rutinaId,
      dateKey,
      numeroSemana,
      nombreDia,
      ejerciciosCompletados,
      ejercicioReemplazos: nextReemplazos,
      diaCompletado,
      diaOmitido,
    });
    onApplied?.(reemplazo);
    setOpen(false);
  }

  if (!open) {
    return (
      <Button type="button" variant="ghost" className="ap-btn-sm" onClick={() => setOpen(true)}>
        Cambiar por otro de la playlist
      </Button>
    );
  }

  const totalOpciones = grupos.reduce((sum, g) => sum + g.ejercicios.length, 0);

  return (
    <div className="sustitucion-ejercicio-flow" role="dialog" aria-label="Reemplazar ejercicio">
      <header>
        <p>
          Reemplazar <strong>{slotEjercicioNombre}</strong>
        </p>
        <button type="button" onClick={() => setOpen(false)} aria-label="Cerrar">
          ×
        </button>
      </header>
      {loading ? <p>Cargando opciones…</p> : null}
      {error ? <p className="auth-error">{error}</p> : null}
      {!loading && totalOpciones === 0 ? (
        <p>No hay reemplazos guardados en playlists para este ejercicio.</p>
      ) : null}
      {grupos.map((grupo) => (
        <div key={grupo.playlistTitulo} className="sustitucion-ejercicio-flow__grupo">
          <p className="sustitucion-ejercicio-flow__playlist">{grupo.playlistTitulo}</p>
          <ul>
            {grupo.ejercicios.map((ej) => (
              <li key={ej.id}>
                <button type="button" onClick={() => void confirmar(ej)}>
                  {ej.nombre}
                </button>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}