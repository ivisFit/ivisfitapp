"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { Button } from "@/components";
import { useAuth } from "@/context/AuthContext";
import { apiFetch } from "@/lib/api";
import {
  POLITICA_USO_IA_PDF_PATH,
  POLITICA_USO_IA_VERSION,
} from "@/features/legal/politica-uso-ia";
import { publicRoutes } from "@/routes/paths";
import "@/features/legal/politica-uso-ia.css";

export function AceptarPoliticaIaPanel() {
  const { refreshProfile } = useAuth();
  const [acepta, setAcepta] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!acepta || submitting) return;

    setSubmitting(true);
    setError(null);
    try {
      await apiFetch("/api/me/consentimiento-ia", {
        method: "POST",
        body: JSON.stringify({ version: POLITICA_USO_IA_VERSION }),
      });
      await refreshProfile({ silent: true });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No se pudo guardar la aceptación. Intentá de nuevo.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="page">
      <form className="feature-card politica-ia-aceptar-form" onSubmit={(event) => void handleSubmit(event)}>
        <h1>Política de uso de IA</h1>
        <p>
          Para usar sustituciones e ideas de menú con IA, el coach de progreso y
          los borradores nutricionales de tu profe, IVIIS FIT necesita tu
          aceptación. Sin eso no enviamos tus datos a la inteligencia artificial.
        </p>
        <label className="auth-checkbox politica-ia-aceptar">
          <input
            type="checkbox"
            name="aceptaPoliticaIa"
            checked={acepta}
            onChange={(event) => setAcepta(event.target.checked)}
          />
          <span>
            Acepto la{" "}
            <Link href={publicRoutes.politicaUsoIa}>política de uso de IA</Link>{" "}
            (versión {POLITICA_USO_IA_VERSION}) y autorizo el envío de los datos
            que describe. También podés{" "}
            <a href={POLITICA_USO_IA_PDF_PATH} download>
              descargar el PDF
            </a>
            .
          </span>
        </label>
        {error ? <p className="auth-error">{error}</p> : null}
        <Button type="submit" disabled={!acepta || submitting}>
          {submitting ? "Guardando..." : "Aceptar y continuar"}
        </Button>
      </form>
    </div>
  );
}
