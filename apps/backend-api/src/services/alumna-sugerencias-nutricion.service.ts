import {
  Alimento,
  EvaluacionNutricional,
  PlanNutricional,
  Usuario,
  type CreatePlanNutricionalInput,
} from "@ivisfit/database";
import { type CatalogAlimentoMacros } from "../lib/alimento-catalog-match.js";
import {
  alimentoApareceEnPlan,
  buildAlternativasSustitucion,
  formatSustitucionReply,
  mensajeCatalogoVacio,
  responseIncludesAlternativas,
  toSugerenciasCatalogo,
} from "../lib/sustitucion-alimento.js";
import { assertConsentimientoIa } from "../lib/consentimiento-ia.js";
import { buildWhatsAppIvisHref } from "../lib/whatsapp.js";
import { detectEscalation, ESCALATION_REPLY } from "./assistant-gemini.service.js";
import { isGeminiConfigured } from "./gemini-client.js";
import { nutritionGeminiService } from "./nutrition-gemini.service.js";

export type SustitucionAlumnaInput = {
  alimento: string;
  gramos: number;
};

export type IdeasMenuAlumnaInput = {
  comidaNombre: string;
  ingredientes: Array<{ nombre: string; cantidad: number; unidad: string }>;
};

export const alumnaSugerenciasNutricionService = {
  async sustitucionAlimento(alumnaId: string, payload: SustitucionAlumnaInput) {
    await assertConsentimientoIa(alumnaId);

    const alimento = payload.alimento.trim();
    const gramos = payload.gramos;

    const textoEscalacion = `${alimento} ${gramos}g`;
    if (detectEscalation(textoEscalacion)) {
      const alumna = await Usuario.findById(alumnaId).select("nombre");
      const whatsappHref = buildWhatsAppIvisHref(
        alumna?.nombre,
        "me gustaría contarte algo importante",
      );
      return {
        reply: ESCALATION_REPLY,
        escalated: true,
        whatsappHref,
      };
    }

    const [evaluacion, plan, alumna, catalogoRaw] = await Promise.all([
      EvaluacionNutricional.findOne({ alumnaId, completada: true }),
      PlanNutricional.findOne({ alumnaId, estado: "publicado" }).sort({
        publicadoAt: -1,
      }),
      Usuario.findById(alumnaId).select("nombre"),
      Alimento.find({ activo: true })
        .select("nombre categoria porcionReferencia macrosPorPorcion")
        .lean(),
    ]);

    const catalogo = catalogoRaw as unknown as CatalogAlimentoMacros[];
    const planContext = plan
      ? {
          titulo: plan.titulo,
          macrosObjetivo: plan.macrosObjetivo,
          dias: plan.dias,
          observacionesProfe: plan.observacionesProfe ?? undefined,
        }
      : undefined;

    if (catalogo.length === 0) {
      return {
        reply: mensajeCatalogoVacio(),
        escalated: false,
        whatsappHref: undefined as string | undefined,
      };
    }

    const alternativas = buildAlternativasSustitucion({
      alimento,
      gramos,
      catalogo,
      evaluacion: evaluacion?.toObject(),
      plan: plan ?? undefined,
    });

    const enPlan = alimentoApareceEnPlan(alimento, plan ?? undefined);
    let reply = formatSustitucionReply(alimento, gramos, alternativas, { enPlan });

    if (isGeminiConfigured() && alternativas.length >= 1) {
      const sugerenciasCatalogo = toSugerenciasCatalogo(alternativas);
      const polished = await nutritionGeminiService.sustitucionAlimento({
        alimento,
        gramos,
        evaluacion: evaluacion?.toObject(),
        plan: planContext,
        alumnaNombre: alumna?.nombre,
        sugerenciasCatalogo,
        preserveAlternatives: true,
      });
      if (responseIncludesAlternativas(polished, alternativas)) {
        reply = polished;
      }
    }

    return { reply, escalated: false, whatsappHref: undefined as string | undefined };
  },

  async ideasMenu(alumnaId: string, payload: IdeasMenuAlumnaInput) {
    await assertConsentimientoIa(alumnaId);

    const [evaluacion, plan, alumna] = await Promise.all([
      EvaluacionNutricional.findOne({ alumnaId, completada: true }),
      PlanNutricional.findOne({ alumnaId, estado: "publicado" }).sort({
        publicadoAt: -1,
      }),
      Usuario.findById(alumnaId).select("nombre"),
    ]);

    const planContext = plan
      ? ({
          titulo: plan.titulo,
          macrosObjetivo: plan.macrosObjetivo,
          dias: plan.dias,
          observacionesProfe: plan.observacionesProfe ?? undefined,
        } satisfies Pick<
          CreatePlanNutricionalInput,
          "titulo" | "macrosObjetivo" | "dias" | "observacionesProfe"
        >)
      : undefined;

    const reply = await nutritionGeminiService.ideasMenuComida({
      comidaNombre: payload.comidaNombre,
      ingredientes: payload.ingredientes,
      evaluacion: evaluacion?.toObject(),
      plan: planContext,
      alumnaNombre: alumna?.nombre,
    });

    return { reply };
  },
};