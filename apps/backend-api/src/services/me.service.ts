import type { Request } from "express";
import {
  Usuario,
  POLITICA_USO_IA_VERSION,
  resolveModoPlan,
  type AceptarConsentimientoIaInput,
  type CompletarOnboardingInput,
  type UpdateMeProfileInput,
  type UpdateNotificacionesInput,
} from "@ivisfit/database";
import {
  destroyCloudinaryAsset,
  uploadFotoPerfil,
} from "./cloudinary.service.js";
import { AppError } from "../utils/errors.js";
import { aplicarNombreApellido } from "../lib/nombre-alumno.js";
import { syncBetterAuthName } from "./auth-user-sync.service.js";

const NOTIFICACIONES_DEFAULT = {
  pushHabilitado: false,
  recordatoriosEntrenamiento: true,
  horaEntrenamiento: null,
  notificarLogros: true,
  notificarCheckins: true,
} as const;

export function resolveEstadoAdmision(usuario: {
  rol: string;
  estadoAdmision?: string;
}) {
  if (usuario.rol !== "alumna") return "admitida";
  return usuario.estadoAdmision ?? "admitida";
}

function serializeUsuario(usuario: {
  _id: { toString(): string };
  nombre: string;
  apellido?: string | null;
  correo: string;
  telefono: string;
  rol: string;
  mutualista?: string;
  sexo?: string;
  alturaCm?: number;
  circunferenciasHabilitadas?: boolean;
  soloAlimentacion?: boolean;
  modoPlan?: string | null;
  fechaNacimiento?: Date;
  coberturaEmergenciaMedica?: string;
  lesionesPatologias?: string;
  alergias?: string;
  cedula?: string;
  estadoAdmision?: string;
  metodoComprobante?: string;
  comprobantePago?: {
    url?: string;
    publicId?: string;
    nombreArchivo?: string;
    formato?: string;
    bytes?: number;
    uploadedAt?: Date;
  };
  fotoPerfil?: {
    url?: string;
    publicId?: string;
    uploadedAt?: Date;
  };
  fechaRegistro?: Date;
  createdAt?: Date;
  tutorialesVistos?: boolean;
  onboarding?: {
    completado?: boolean;
    version?: number;
  };
  notificaciones?: {
    pushHabilitado?: boolean;
    recordatoriosEntrenamiento?: boolean;
    horaEntrenamiento?: string | null;
    notificarLogros?: boolean;
    notificarCheckins?: boolean;
  };
  gamificacion?: {
    xpTotal?: number;
    nivel?: number;
    rachaActual?: number;
    rachaMaxima?: number;
    badges?: Array<{ codigo?: string; desbloqueadoAt?: Date }>;
  };
  healthChangesPending?: unknown;
  membresia?: {
    estado?: string;
    fechaVencimiento?: Date | null;
  };
  consentimientoIa?: {
    version?: string;
    aceptadoAt?: Date;
  };
}) {
  const notificaciones = {
    ...NOTIFICACIONES_DEFAULT,
    ...(usuario.notificaciones ?? {}),
  };
  const modoPlan = resolveModoPlan(usuario);

  return {
    id: usuario._id.toString(),
    nombre: usuario.nombre,
    apellido: usuario.apellido?.trim() || undefined,
    correo: usuario.correo,
    telefono: usuario.telefono,
    rol: usuario.rol,
    mutualista: usuario.mutualista,
    sexo: usuario.sexo,
    alturaCm: usuario.alturaCm,
    circunferenciasHabilitadas: usuario.circunferenciasHabilitadas === true,
    modoPlan,
    soloAlimentacion: modoPlan === "alimentacion",
    tutorialesVistos: usuario.tutorialesVistos === true,
    onboardingCompletado: usuario.onboarding?.completado === true,
    notificaciones,
    gamificacion: usuario.gamificacion ?? {
      xpTotal: 0,
      nivel: 1,
      rachaActual: 0,
      rachaMaxima: 0,
      badges: [],
    },
    fechaNacimiento: usuario.fechaNacimiento,
    coberturaEmergenciaMedica: usuario.coberturaEmergenciaMedica,
    lesionesPatologias: usuario.lesionesPatologias,
    alergias: usuario.alergias,
    cedula: usuario.cedula,
    estadoAdmision: resolveEstadoAdmision(usuario),
    metodoComprobante: usuario.metodoComprobante,
    comprobantePago: usuario.comprobantePago,
    fotoPerfil: usuario.fotoPerfil,
    fechaRegistro: usuario.fechaRegistro,
    createdAt: usuario.createdAt,
    healthChangesPending: usuario.healthChangesPending,
    membresia: usuario.membresia
      ? {
          estado: usuario.membresia.estado,
          fechaVencimiento: usuario.membresia.fechaVencimiento ?? null,
        }
      : undefined,
    consentimientoIa: usuario.consentimientoIa?.version
      ? {
          version: usuario.consentimientoIa.version,
          aceptadoAt: usuario.consentimientoIa.aceptadoAt,
        }
      : undefined,
  };
}

async function findUsuarioBySession(req: Request) {
  const correo = req.session?.user?.email;
  const sessionUser = req.session?.user;

  if (!correo || !sessionUser) {
    throw new AppError(401, "No autenticado");
  }

  let usuario = await Usuario.findOne({ correo });

  // Sesión válida en Better Auth pero sin fila en `usuarios` (migraciones / sync incompleto).
  if (!usuario) {
    const rol = sessionUser.rol === "profe" ? "profe" : "alumna";
    usuario = await Usuario.findOneAndUpdate(
      { correo },
      {
        nombre: sessionUser.name ?? correo,
        correo,
        telefono: "",
        rol,
        fechaRegistro: new Date(),
        ...(rol === "alumna" ? { estadoAdmision: "pendiente" as const } : {}),
      },
      { upsert: true, new: true },
    );
  }

  if (!usuario) {
    throw new AppError(404, "Usuario no encontrado");
  }

  return usuario;
}

export async function getUsuarioForSession(req: Request) {
  const usuario = await findUsuarioBySession(req);
  return serializeUsuario(usuario);
}

export async function aceptarConsentimientoIa(
  req: Request,
  input: AceptarConsentimientoIaInput,
) {
  const usuario = await findUsuarioBySession(req);
  if (usuario.rol !== "alumna") {
    throw new AppError(403, "No tenés permiso para esta acción");
  }
  if (input.version !== POLITICA_USO_IA_VERSION) {
    throw new AppError(400, "La versión de la política no está vigente");
  }

  usuario.consentimientoIa = {
    version: input.version,
    aceptadoAt: new Date(),
  };
  await usuario.save();
  return serializeUsuario(usuario);
}

export async function marcarTutorialesVistos(req: Request) {
  const usuario = await findUsuarioBySession(req);

  if (!usuario.tutorialesVistos) {
    usuario.tutorialesVistos = true;
    await usuario.save();
  }

  return serializeUsuario(usuario);
}

export async function completarOnboarding(
  req: Request,
  input: CompletarOnboardingInput,
) {
  const usuario = await findUsuarioBySession(req);

  if (!usuario.onboarding?.completado) {
    usuario.onboarding = { completado: true, version: 1 };
  }

  const actuales = usuario.notificaciones ?? {};
  usuario.notificaciones = {
    ...NOTIFICACIONES_DEFAULT,
    ...actuales,
    recordatoriosEntrenamiento:
      input.recordatoriosEntrenamiento ??
      actuales.recordatoriosEntrenamiento ??
      NOTIFICACIONES_DEFAULT.recordatoriosEntrenamiento,
    horaEntrenamiento:
      input.horaEntrenamiento ?? actuales.horaEntrenamiento ?? null,
    notificarLogros:
      input.recordatoriosPush ??
      actuales.notificarLogros ??
      NOTIFICACIONES_DEFAULT.notificarLogros,
  };
  await usuario.save();

  return serializeUsuario(usuario);
}

export async function updatePerfilForSession(
  req: Request,
  input: UpdateMeProfileInput,
) {
  const usuario = await findUsuarioBySession(req);
  const previousNombre = usuario.nombre;

  if (input.nombre !== undefined || input.apellido !== undefined) {
    const aplicado = aplicarNombreApellido(usuario, {
      nombre: input.nombre,
      apellido: input.apellido,
    });
    if (!aplicado) {
      throw new AppError(400, "El nombre es requerido");
    }
    usuario.nombre = aplicado.nombre;
    usuario.apellido = aplicado.apellido ?? "";
  }
  if (input.telefono !== undefined) {
    usuario.telefono = input.telefono.trim();
  }
  if (input.cedula !== undefined) {
    usuario.cedula = input.cedula === "" ? undefined : input.cedula;
  }
  if (input.fechaNacimiento !== undefined) {
    usuario.fechaNacimiento = input.fechaNacimiento;
  }
  if (input.sexo !== undefined) {
    usuario.sexo = input.sexo;
  }
  if (input.alturaCm !== undefined) {
    usuario.alturaCm = input.alturaCm;
  }

  await usuario.save();

  if (usuario.nombre.trim() !== previousNombre.trim()) {
    await syncBetterAuthName({
      email: usuario.correo,
      name: usuario.nombre,
    });
  }

  return serializeUsuario(usuario);
}

export async function updateNotificaciones(
  req: Request,
  input: UpdateNotificacionesInput,
) {
  const usuario = await findUsuarioBySession(req);

  usuario.notificaciones = {
    ...NOTIFICACIONES_DEFAULT,
    ...(usuario.notificaciones ?? {}),
    ...input,
  };
  await usuario.save();

  return serializeUsuario(usuario);
}

export async function requestHealthChangesForSession(
  req: Request,
  data: import("@ivisfit/database").HealthChangesRequestInput,
) {
  const usuario = await findUsuarioBySession(req);
  const { usuariosService } = await import("./usuarios.service.js");
  const updated = await usuariosService.requestHealthChanges(
    usuario._id.toString(),
    data,
  );
  return serializeUsuario(updated);
}

export async function setFotoPerfil(
  req: Request,
  file: Buffer,
  contentType: string,
  filename: string,
) {
  const usuario = await findUsuarioBySession(req);
  const previousPublicId = usuario.fotoPerfil?.publicId;

  let uploaded;
  try {
    uploaded = await uploadFotoPerfil({
      file,
      contentType,
      filename,
    });
  } catch (error) {
    if (error instanceof AppError) throw error;
    console.error("[setFotoPerfil] cloudinary", {
      contentType,
      bytes: file.length,
      error,
    });
    throw new AppError(502, "No se pudo subir la foto. Reintentá en unos segundos.");
  }

  const fotoPerfil = {
    url: uploaded.url,
    publicId: uploaded.publicId,
    uploadedAt: new Date(uploaded.uploadedAt),
  };

  let updated;
  try {
    updated = await Usuario.findByIdAndUpdate(
      usuario._id,
      { $set: { fotoPerfil } },
      { new: true, runValidators: true },
    );
  } catch (error) {
    console.error("[setFotoPerfil] save", { usuarioId: usuario._id, error });
    throw new AppError(500, "No se pudo guardar la foto de perfil.");
  }

  if (!updated) {
    throw new AppError(404, "Usuario no encontrado");
  }

  if (previousPublicId && previousPublicId !== uploaded.publicId) {
    try {
      await destroyCloudinaryAsset(previousPublicId);
    } catch {
      // Best-effort cleanup; profile update already succeeded.
    }
  }

  return serializeUsuario(updated);
}

export async function removeFotoPerfil(req: Request) {
  const usuario = await findUsuarioBySession(req);
  const previousPublicId = usuario.fotoPerfil?.publicId;

  if (!previousPublicId) {
    throw new AppError(404, "No tenés foto de perfil para eliminar");
  }

  try {
    await destroyCloudinaryAsset(previousPublicId);
  } catch {
    // Best-effort cleanup; still clear DB reference.
  }

  const updated = await Usuario.findByIdAndUpdate(
    usuario._id,
    { $unset: { fotoPerfil: 1 } },
    { new: true },
  );

  if (!updated) {
    throw new AppError(404, "Usuario no encontrado");
  }

  return serializeUsuario(updated);
}
