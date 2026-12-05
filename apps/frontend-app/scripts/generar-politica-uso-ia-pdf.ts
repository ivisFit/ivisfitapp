import { writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { buildPoliticaUsoIaPdf } from "../src/features/legal/build-politica-uso-ia-pdf";

const out = resolve(
  dirname(fileURLToPath(import.meta.url)),
  "../public/politica-uso-ia.pdf",
);

const doc = buildPoliticaUsoIaPdf();
writeFileSync(out, Buffer.from(doc.output("arraybuffer")));
console.log(`PDF escrito en ${out}`);
