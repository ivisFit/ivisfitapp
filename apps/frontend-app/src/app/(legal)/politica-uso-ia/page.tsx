import type { Metadata } from "next";
import Link from "next/link";
import {
  POLITICA_USO_IA_FECHA,
  POLITICA_USO_IA_INTRO,
  POLITICA_USO_IA_PDF_FILENAME,
  POLITICA_USO_IA_PDF_PATH,
  POLITICA_USO_IA_RESPONSABLE,
  POLITICA_USO_IA_SECCIONES,
  POLITICA_USO_IA_TITULO,
  POLITICA_USO_IA_VERSION,
} from "@/features/legal/politica-uso-ia";
import "@/features/legal/politica-uso-ia.css";

export const metadata: Metadata = {
  title: "Política de uso de IA | IVIS Fit",
  description:
    "Cómo IVIIS FIT usa inteligencia artificial, qué datos se envían y cómo aceptar o retirar ese uso.",
};

export default function PoliticaUsoIaPage() {
  return (
    <main className="politica-ia">
      <article className="politica-ia__article">
        <p className="politica-ia__kicker">{POLITICA_USO_IA_RESPONSABLE}</p>
        <h1>{POLITICA_USO_IA_TITULO}</h1>
        <p className="politica-ia__meta">
          Uruguay · Versión {POLITICA_USO_IA_VERSION} · {POLITICA_USO_IA_FECHA}
        </p>

        {POLITICA_USO_IA_INTRO.map((parrafo) => (
          <p key={parrafo}>{parrafo}</p>
        ))}

        {POLITICA_USO_IA_SECCIONES.map((seccion) => (
          <section key={seccion.titulo}>
            <h2>{seccion.titulo}</h2>
            {seccion.bloques.map((bloque) => {
              if (bloque.tipo === "parrafo") {
                return <p key={bloque.texto}>{bloque.texto}</p>;
              }
              return (
                <ul key={bloque.items.join("|")}>
                  {bloque.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              );
            })}
          </section>
        ))}

        <div className="politica-ia__actions">
          <a
            className="politica-ia__download"
            href={POLITICA_USO_IA_PDF_PATH}
            download={POLITICA_USO_IA_PDF_FILENAME}
          >
            Descargar PDF
          </a>
          <Link href="/">Volver al inicio</Link>
        </div>
      </article>
    </main>
  );
}
