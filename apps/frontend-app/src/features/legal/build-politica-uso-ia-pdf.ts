import { jsPDF } from "jspdf";
import {
  POLITICA_USO_IA_FECHA,
  POLITICA_USO_IA_INTRO,
  POLITICA_USO_IA_RESPONSABLE,
  POLITICA_USO_IA_SECCIONES,
  POLITICA_USO_IA_TITULO,
  POLITICA_USO_IA_VERSION,
} from "./politica-uso-ia";

const MARGIN = 18;
const PAGE_WIDTH = 210;
const PAGE_HEIGHT = 297;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN * 2;
const BOTTOM = PAGE_HEIGHT - 18;

function ensureSpace(doc: jsPDF, y: number, needed: number): number {
  if (y + needed <= BOTTOM) return y;
  doc.addPage();
  return MARGIN;
}

function writeWrapped(
  doc: jsPDF,
  text: string,
  y: number,
  options?: { indent?: number; size?: number; style?: "normal" | "bold"; gap?: number },
): number {
  const indent = options?.indent ?? 0;
  const size = options?.size ?? 10.5;
  const gap = options?.gap ?? 5;
  doc.setFont("helvetica", options?.style ?? "normal");
  doc.setFontSize(size);
  const lines = doc.splitTextToSize(text, CONTENT_WIDTH - indent) as string[];
  for (const line of lines) {
    y = ensureSpace(doc, y, gap);
    doc.text(line, MARGIN + indent, y);
    y += gap;
  }
  return y;
}

export function buildPoliticaUsoIaPdf(): jsPDF {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  let y = MARGIN;

  doc.setTextColor(20);
  y = writeWrapped(doc, POLITICA_USO_IA_RESPONSABLE, y, {
    size: 11,
    style: "bold",
    gap: 6,
  });
  y = writeWrapped(doc, POLITICA_USO_IA_TITULO, y, {
    size: 16,
    style: "bold",
    gap: 7,
  });
  y = writeWrapped(
    doc,
    `Uruguay · Versión ${POLITICA_USO_IA_VERSION} · ${POLITICA_USO_IA_FECHA}`,
    y,
    { size: 10, gap: 5 },
  );
  y += 3;

  for (const parrafo of POLITICA_USO_IA_INTRO) {
    y = writeWrapped(doc, parrafo, y, { gap: 5 });
    y += 1.5;
  }

  y += 2;

  for (const seccion of POLITICA_USO_IA_SECCIONES) {
    y = ensureSpace(doc, y, 12);
    y += 2;
    y = writeWrapped(doc, seccion.titulo, y, { size: 12, style: "bold", gap: 6 });
    for (const bloque of seccion.bloques) {
      if (bloque.tipo === "parrafo") {
        y = writeWrapped(doc, bloque.texto, y, { gap: 5 });
        y += 1.5;
        continue;
      }
      for (const item of bloque.items) {
        y = writeWrapped(doc, `- ${item}`, y, { indent: 2, gap: 5 });
      }
      y += 1.5;
    }
  }

  const pages = doc.getNumberOfPages();
  for (let page = 1; page <= pages; page += 1) {
    doc.setPage(page);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(110);
    doc.text(
      `${POLITICA_USO_IA_RESPONSABLE} · Política de uso de IA · ${POLITICA_USO_IA_VERSION} · ${page}/${pages}`,
      MARGIN,
      PAGE_HEIGHT - 10,
    );
    doc.setTextColor(20);
  }

  return doc;
}
