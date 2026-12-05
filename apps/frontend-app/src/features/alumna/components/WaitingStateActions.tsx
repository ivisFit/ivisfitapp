"use client";

import { buildWhatsAppIvisHref } from "@/lib/whatsapp";

type WaitingStateActionsProps = {
  nombre?: string;
  whatsappTema: string;
};

export function WaitingStateActions({
  nombre,
  whatsappTema,
}: WaitingStateActionsProps) {
  return (
    <div className="waiting-state__actions">
      <a
        className="btn btn--primary"
        href={buildWhatsAppIvisHref(nombre, whatsappTema)}
        target="_blank"
        rel="noreferrer"
      >
        Escribir por WhatsApp
      </a>
    </div>
  );
}
