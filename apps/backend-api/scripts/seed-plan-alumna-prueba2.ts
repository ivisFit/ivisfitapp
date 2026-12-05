import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  Alimento,
  EvaluacionNutricional,
  PlanNutricional,
  Usuario,
  calculateMacrosObjetivo,
  connectDB,
} from "@ivisfit/database";
import mongoose from "mongoose";
import { planNutricionalService } from "../src/services/plan-nutricional.service.js";

const envPath = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../.env",
);

dotenv.config({ path: envPath });

const ALUMNA_EMAIL = "alumna.prueba2@ivisfit.com";
const SEED_TITULO = "Plan Alumna Prueba 2";

const DIAS_SEMANA = [
  "Lunes",
  "Martes",
  "Miércoles",
  "Jueves",
  "Viernes",
  "Sábado",
  "Domingo",
] as const;

type IngSeed = {
  nombre: string;
  cantidad: number;
  unidad: "g" | "ml" | "unidad";
};

const COMIDAS_BASE: {
  nombre: string;
  horario: string;
  preparacion?: string;
  notas?: string;
  ingredientes: IngSeed[];
}[] = [
  {
    nombre: "Desayuno",
    horario: "07:45",
    preparacion: "Mezclá el yogur con la avena y sumá la fruta al final.",
    ingredientes: [
      { nombre: "Yogur griego", cantidad: 170, unidad: "g" },
      { nombre: "Avena arrollada", cantidad: 30, unidad: "g" },
      { nombre: "Banana", cantidad: 1, unidad: "unidad" },
    ],
  },
  {
    nombre: "Almuerzo",
    horario: "13:00",
    preparacion:
      "Plancha de pollo con arroz y ensalada de hojas verdes con aceite de oliva.",
    ingredientes: [
      { nombre: "Pechuga de pollo", cantidad: 140, unidad: "g" },
      { nombre: "Arroz integral cocido", cantidad: 160, unidad: "g" },
      { nombre: "Lechuga", cantidad: 80, unidad: "g" },
      { nombre: "Aceite de oliva", cantidad: 8, unidad: "ml" },
    ],
  },
  {
    nombre: "Merienda",
    horario: "17:15",
    ingredientes: [
      { nombre: "Yogur griego light", cantidad: 150, unidad: "g" },
      { nombre: "Almendras", cantidad: 15, unidad: "g" },
    ],
  },
  {
    nombre: "Cena",
    horario: "21:00",
    preparacion: "Merluza al horno con batata y brócoli al vapor.",
    ingredientes: [
      { nombre: "Merluza", cantidad: 160, unidad: "g" },
      { nombre: "Batata cocida", cantidad: 180, unidad: "g" },
      { nombre: "Brócoli cocido", cantidad: 120, unidad: "g" },
    ],
  },
];

async function main() {
  await connectDB();

  const alumna = await Usuario.findOne({
    correo: ALUMNA_EMAIL.toLowerCase(),
    rol: "alumna",
  });

  if (!alumna) {
    console.error(
      `No se encontró ${ALUMNA_EMAIL}. Corré: pnpm --filter @ivisfit/backend-api seed:alumna-prueba2`,
    );
    process.exit(1);
  }

  if (!alumna.alturaCm || alumna.alturaCm <= 0) {
    alumna.alturaCm = 165;
  }
  if (!alumna.sexo) {
    alumna.sexo = "mujer";
  }
  if (!alumna.fechaNacimiento) {
    alumna.fechaNacimiento = new Date("1998-06-12T12:00:00.000Z");
  }
  await alumna.save();

  const evaluacionPayload = {
    alumnaId: alumna._id,
    edad: 27,
    sexo: "mujer" as const,
    estaturaCm: alumna.alturaCm,
    pesoActualKg: 64,
    pesoObjetivoKg: 62,
    fechaObjetivo: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000),
    nivelActividad: "moderado" as const,
    ocupacion: "activo" as const,
    objetivo: "recomposicion" as const,
    preferenciasAlimentarias: ["omnivoro" as const],
    restricciones: [] as const,
    alergias: [] as string[],
    alimentosFavoritos: ["Yogur griego", "Pechuga de pollo"],
    alimentosEvitados: [] as string[],
    horariosDisponibles: ["manana" as const, "tarde" as const, "noche" as const],
    cantidadComidas: 4,
    presupuestoAproximado: "medio" as const,
    tiempoCocinaMinutos: 35,
    completada: true,
  };

  const evaluacion = await EvaluacionNutricional.findOneAndUpdate(
    { alumnaId: alumna._id },
    { $set: evaluacionPayload },
    { upsert: true, new: true },
  );

  const macrosObjetivo = calculateMacrosObjetivo(evaluacion.toObject());

  const alimentos = await Alimento.find({ activo: true }).lean();
  if (alimentos.length === 0) {
    console.error(
      "No hay alimentos en el catálogo. Corré: pnpm --filter @ivisfit/backend-api seed:alimentos",
    );
    process.exit(1);
  }

  const byNombre = new Map(
    alimentos.map((item) => [item.nombre.toLowerCase(), item]),
  );

  function mapIngredientes(list: IngSeed[]) {
    return list.map((ing) => {
      const match = byNombre.get(ing.nombre.toLowerCase());
      return {
        nombre: ing.nombre,
        cantidad: ing.cantidad,
        unidad: ing.unidad,
        ...(match ? { alimentoId: String(match._id) } : {}),
      };
    });
  }

  const dias = DIAS_SEMANA.map((nombre) => ({
    nombre,
    comidas: COMIDAS_BASE.map((comida) => ({
      ...comida,
      ingredientes: mapIngredientes(comida.ingredientes),
    })),
  }));

  await PlanNutricional.deleteMany({
    alumnaId: alumna._id,
    estado: "borrador",
  });

  await PlanNutricional.updateMany(
    { alumnaId: alumna._id, estado: "publicado" },
    { $set: { estado: "archivado" } },
  );

  const plan = await planNutricionalService.create({
    alumnaId: String(alumna._id),
    evaluacionId: String(evaluacion._id),
    titulo: SEED_TITULO,
    observacionesProfe:
      "¡Hola! Este es tu plan de prueba con menú de lunes a domingo. Si algo no te cierra, escribile a Ivis por WhatsApp.",
    macrosObjetivo,
    dias,
    generadoPorIa: false,
  });

  plan.notificacionEnviada = true;
  await plan.save();

  const published = await planNutricionalService.publish(String(plan._id));

  console.log(
    `Listo: plan "${published.titulo}" publicado para ${alumna.nombre} (${ALUMNA_EMAIL}).`,
  );
  console.log(`Plan ID: ${published._id}`);
  console.log(`Días: ${published.dias.map((d) => d.nombre).join(", ")}`);
  console.log(
    `Macros objetivo: ${macrosObjetivo.kcal} kcal · P ${macrosObjetivo.proteinaG}g · C ${macrosObjetivo.carbohidratosG}g · G ${macrosObjetivo.grasasG}g`,
  );

  await mongoose.disconnect();
  process.exit(0);
}

main().catch((error) => {
  console.error("Error al sembrar plan nutricional:", error);
  process.exit(1);
});