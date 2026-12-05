"use client";

import Link from "next/link";
import { getProfeWhatsappUrl } from "@/features/auth/lib/register-form";
import { POLITICA_USO_IA_PDF_PATH } from "@/features/legal/politica-uso-ia";
import { publicRoutes } from "@/routes/paths";

type RegisterStepComprobanteProps = {
  comprobante: File | null;
  aceptaPoliticaIa: boolean;
  onComprobanteChange: (file: File | null) => void;
  onAceptaPoliticaIaChange: (acepta: boolean) => void;
};

export function RegisterStepComprobante({
  comprobante,
  aceptaPoliticaIa,
  onComprobanteChange,
  onAceptaPoliticaIaChange,
}: RegisterStepComprobanteProps) {
  return (
    <div className="register-stepper__fields">
      <div className="auth-callout">
        <p>
          ¿Todavía no tenés plan o no sabés cómo pagar?{" "}
          <a
            className="auth-link"
            href={getProfeWhatsappUrl()}
            target="_blank"
            rel="noreferrer"
          >
            escribime
          </a>
        </p>
      </div>

      <label className="register-stepper__upload" htmlFor="comprobante">
        <span className="register-stepper__upload-label">Comprobante de pago</span>
        <span className="register-stepper__upload-zone">
          <span className="register-stepper__upload-icon" aria-hidden="true">
            ↑
          </span>
          <span className="register-stepper__upload-text">
            {comprobante
              ? comprobante.name
              : "Tocá para elegir un archivo"}
          </span>
          <span className="register-stepper__upload-hint">
            PDF, JPG, PNG o WebP — máx. 5 MB
          </span>
        </span>
        <input
          id="comprobante"
          className="register-stepper__upload-input"
          type="file"
          accept="application/pdf,image/jpeg,image/png,image/webp"
          onChange={(event) =>
            onComprobanteChange(event.target.files?.[0] ?? null)
          }
        />
      </label>

      <label className="auth-checkbox politica-ia-aceptar">
        <input
          type="checkbox"
          name="aceptaPoliticaIa"
          checked={aceptaPoliticaIa}
          onChange={(event) => onAceptaPoliticaIaChange(event.target.checked)}
        />
        <span>
          Acepto la{" "}
          <Link className="auth-link" href={publicRoutes.politicaUsoIa}>
            política de uso de IA
          </Link>{" "}
          y autorizo a IVIIS FIT a enviar los datos que esa política describe a
          Google para generar respuestas. También podés{" "}
          <a className="auth-link" href={POLITICA_USO_IA_PDF_PATH} download>
            descargar el PDF
          </a>
          .
        </span>
      </label>
    </div>
  );
}
