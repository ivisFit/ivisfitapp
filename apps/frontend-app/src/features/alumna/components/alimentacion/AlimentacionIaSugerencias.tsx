"use client";

import { useState } from "react";
import { Button } from "@/components";
import { useAuth } from "@/context/AuthContext";
import { SustitucionAlimentoFlow } from "@/features/alumna/components/alimentacion/SustitucionAlimentoFlow";
import { AceptarPoliticaIaPanel } from "@/features/legal/AceptarPoliticaIaPanel";
import { POLITICA_USO_IA_VERSION } from "@/features/legal/politica-uso-ia";
import { apiFetch } from "@/lib/api";
import type { ComidaPlan } from "@/features/alumna/types/plan-nutricional";

function gramosEquivalentes(cantidad: number, unidad: string): number {
  if (unidad === "g" || unidad === "ml") return cantidad;
  return Math.max(1, cantidad * 50);
}

type AlimentacionIaSugerenciasProps = {
  comida: ComidaPlan;
};

export function AlimentacionIaSugerencias({ comida }: AlimentacionIaSugerenciasProps) {
  const { user } = useAuth();
  const aceptoPolitica = user?.consentimientoIaVersion === POLITICA_USO_IA_VERSION;
  const [ingredienteIndex, setIngredienteIndex] = useState<number | null>(null);
  const [ideasReply, setIdeasReply] = useState<string | null>(null);
  const [ideasLoading, setIdeasLoading] = useState(false);
  const [ideasError, setIdeasError] = useState<string | null>(null);

  if (!aceptoPolitica) {
    return (
      <section className="alimentacion-ia-sugerencias">
        <AceptarPoliticaIaPanel />
      </section>
    );
  }

  const ingrediente =
    ingredienteIndex !== null ? comida.ingredientes[ingredienteIndex] : undefined;

  async function pedirIdeas() {
    if (ideasLoading || comida.ingredientes.length === 0) return;
    setIdeasLoading(true);
    setIdeasError(null);
    setIdeasReply(null);
    try {
      const data = await apiFetch<{ reply: string }>("/api/plan-nutricional/ideas-menu", {
        method: "POST",
        body: JSON.stringify({
          comidaNombre: comida.nombre,
          ingredientes: comida.ingredientes.map((ing) => ({
            nombre: ing.nombre,
            cantidad: ing.cantidad,
            unidad: ing.unidad ?? "g",
          })),
        }),
      });
      setIdeasReply(data.reply);
    } catch (err) {
      setIdeasError(err instanceof Error ? err.message : "No se pudieron generar ideas");
    } finally {
      setIdeasLoading(false);
    }
  }

  return (
    <section className="alimentacion-ia-sugerencias" aria-labelledby="alimentacion-ia-title">
      <h2 id="alimentacion-ia-title" className="alimentacion-ia-sugerencias__title">
        Variar esta comida
      </h2>
      <p className="alimentacion-ia-sugerencias__hint">
        Las cantidades salen de tu plan. No hace falta escribir una consulta libre.
      </p>

      {ingredienteIndex === null ? (
        <>
          <p className="alimentacion-ia-sugerencias__sub">Sustituir un alimento</p>
          <ul className="alimentacion-ia-sugerencias__ingredientes">
            {comida.ingredientes.map((ing, index) => (
              <li key={`${ing.nombre}-${index}`}>
                <button
                  type="button"
                  className="alimentacion-ia-sugerencias__ing-btn"
                  onClick={() => setIngredienteIndex(index)}
                >
                  <span>{ing.nombre}</span>
                  <span>
                    {ing.cantidad} {ing.unidad ?? "g"}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <Button type="button" variant="ghost" disabled={ideasLoading} onClick={() => void pedirIdeas()}>
            {ideasLoading ? "Generando ideas…" : "Ideas con estas cantidades"}
          </Button>
        </>
      ) : (
        <>
          <Button type="button" variant="ghost" onClick={() => setIngredienteIndex(null)}>
            ← Volver a la comida
          </Button>
          {ingrediente ? (
            <SustitucionAlimentoFlow
              initialAlimento={ingrediente.nombre}
              initialGramos={gramosEquivalentes(
                ingrediente.cantidad,
                ingrediente.unidad ?? "g",
              )}
              lockInputs
              title={`Alternativas para ${ingrediente.nombre}`}
              description={`Equivalentes para ${ingrediente.cantidad} ${ingrediente.unidad ?? "g"} según tu plan.`}
            />
          ) : null}
        </>
      )}

      {ideasError ? <p className="auth-error">{ideasError}</p> : null}
      {ideasReply ? (
        <div className="alimentacion-ia-sugerencias__ideas" role="status">
          <p>{ideasReply}</p>
        </div>
      ) : null}
    </section>
  );
}