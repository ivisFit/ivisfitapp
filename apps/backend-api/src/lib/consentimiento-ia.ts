import { POLITICA_USO_IA_VERSION, Usuario } from "@ivisfit/database";
import { AppError } from "../utils/errors.js";

export const MENSAJE_FALTA_CONSENTIMIENTO_IA =
  "Falta la aceptación de la política de uso de IA. Aceptala en la app para usar sustituciones e ideas de menú con IA.";

export async function alumnaAceptoPoliticaIa(alumnaId: string): Promise<boolean> {
  const alumna = await Usuario.findById(alumnaId).select("consentimientoIa.version");
  return alumna?.consentimientoIa?.version === POLITICA_USO_IA_VERSION;
}

export async function assertConsentimientoIa(alumnaId: string): Promise<void> {
  if (!(await alumnaAceptoPoliticaIa(alumnaId))) {
    throw new AppError(403, MENSAJE_FALTA_CONSENTIMIENTO_IA);
  }
}
