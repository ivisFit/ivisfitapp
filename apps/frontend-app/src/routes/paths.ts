import type { ModoPlan } from "@/lib/modo-plan";
import type { UserRole } from "@/types/auth";

export const publicRoutes = {
  login: "/login",
  registro: "/registro",
  solicitudPendiente: "/solicitud-pendiente",
  recuperar: "/login/recuperar",
  restablecer: "/login/restablecer",
  politicaUsoIa: "/politica-uso-ia",
} as const;

export const sharedRoutes = {
  ajustes: "/ajustes",
} as const;

export function getHomeRouteForRole(
  role: UserRole,
  options?: { soloAlimentacion?: boolean; modoPlan?: ModoPlan },
): string {
  if (role === "profe") return profeRoutes.panel;
  const modo =
    options?.modoPlan ?? (options?.soloAlimentacion ? "alimentacion" : "ambos");
  if (modo === "alimentacion") return alumnaRoutes.alimentacion;
  return alumnaRoutes.rutina;
}

export const alumnaRoutes = {
  home: "/rutina",
  rutina: "/rutina",
  alimentacion: "/alimentacion",
  alimentacionCompras: "/alimentacion/compras",
  alimentacionObjetivo: "/alimentacion/objetivo",
  evaluacionNutricional: "/evaluacion-nutricional",
  progreso: "/progreso",
  pliegues: "/pliegues",
  circunferencias: "/circunferencias",
  tutoriales: "/tutoriales",
  logros: "/logros",
  bienvenida: "/bienvenida",
  reunion: "/reunion",
  miPerfil: "/mi-perfil",
  biblioteca: "/biblioteca",
} as const;

export const profeRoutes = {
  panel: "/panel",
  admisiones: "/admisiones",
  catalogo: "/catalogo",
  ejercicios: "/ejercicios",
  gestionAlimentos: "/gestion-alimentos",
  alumnas: "/alumnas",
  nuevaRutina: "/rutinas",
  webConfig: "/web-config",
  agenda: "/agenda",
  leadsChatbot: "/leads-chatbot",
  animaciones: "/animaciones",
  automatizaciones: "/automatizaciones",
  notificaciones: "/notificaciones",
} as const;

export function profeAlumnasAdmisionesRoute() {
  return `${profeRoutes.alumnas}?tab=admisiones`;
}

export type AlumnasListaFiltro =
  | "sin_rutina"
  | "eval_sin_plan"
  | "checkins_hoy"
  | "adherencia_baja"
  | "por_vencer"
  | "vencida"
  | "membresias";

export function profeAlumnasFiltroRoute(filtro: AlumnasListaFiltro) {
  return `${profeRoutes.alumnas}?filtro=${filtro}`;
}

export function profeCatalogoAlimentosRoute() {
  return `${profeRoutes.catalogo}?tab=alimentos`;
}

export function profeCatalogoTutorialesRoute() {
  return `${profeRoutes.catalogo}?tab=tutoriales`;
}

export function profeCatalogoPlaylistsRoute() {
  return `${profeRoutes.catalogo}?tab=playlists`;
}

export function profeCatalogoPlaylistRoute(playlistId: string) {
  return `${profeRoutes.catalogo}/playlists/${encodeURIComponent(playlistId)}`;
}

function normalizeCatalogoPath(pathname: string) {
  if (!pathname || pathname === "/") return "/";
  return pathname.replace(/\/$/, "") || "/";
}

export function getCatalogoPlaylistIdFromPath(pathname: string): string | null {
  const current = normalizeCatalogoPath(pathname);
  const match = current.match(/^\/catalogo\/playlists\/([^/]+)$/);
  if (!match?.[1]) return null;
  try {
    return decodeURIComponent(match[1]);
  } catch {
    return match[1];
  }
}

export function isCatalogoPlaylistDetailPath(pathname: string): boolean {
  return getCatalogoPlaylistIdFromPath(pathname) !== null;
}

export function profeCatalogoVideosSemanaRoute() {
  return `${profeRoutes.catalogo}?tab=videos-semana`;
}

export function profeCatalogoAgendaRoute() {
  return profeRoutes.agenda;
}

export function profeWebChatbotRoute() {
  return `${profeRoutes.webConfig}?tab=chatbot`;
}

export function profeAlumnaDetailRoute(id: string) {
  return `/alumnas/${id}`;
}

export function profePlanTemplateDetailRoute(id: string) {
  return `${profeRoutes.nuevaRutina}/${id}`;
}

export type AlumnaDetailTab =
  | "perfil"
  | "rutina"
  | "historial"
  | "seguimiento"
  | "alimentacion"
  | "pliegues";

export function profeAlumnaDetailTabRoute(
  id: string,
  tab: AlumnaDetailTab = "perfil",
) {
  if (tab === "perfil") return profeAlumnaDetailRoute(id);
  return `${profeAlumnaDetailRoute(id)}?tab=${tab}`;
}

export function profeAlumnaSeguimientoRoute(id: string) {
  return profeAlumnaDetailTabRoute(id, "seguimiento");
}

export function profeAlumnaPlieguesRoute(id: string) {
  return profeAlumnaDetailTabRoute(id, "pliegues");
}

export function profeAlumnaPlieguesFotosRoute(id: string) {
  return `/alumnas/${id}/pliegues/fotos`;
}

export type AlimentacionPlanStep = "perfil" | "objetivos" | "comidas" | "revisar";

export const ALIMENTACION_PLAN_STEPS: AlimentacionPlanStep[] = [
  "perfil",
  "objetivos",
  "comidas",
  "revisar",
];

export function profeAlumnaAlimentacionRoute(id: string) {
  return `/alumnas/${id}/alimentacion`;
}

export function profeAlumnaAlimentacionStepRoute(
  id: string,
  step: AlimentacionPlanStep,
) {
  return `${profeAlumnaAlimentacionRoute(id)}/${step}`;
}

export function profeAlumnaAlimentacionTabRoute(id: string) {
  return profeAlumnaDetailTabRoute(id, "alimentacion");
}

export function isAlumnaAlimentacionPlanPath(pathname: string, alumnaId: string) {
  return pathname.startsWith(`${profeAlumnaAlimentacionRoute(alumnaId)}/`) ||
    pathname === profeAlumnaAlimentacionRoute(alumnaId);
}

export function isAlumnaDetailPath(pathname: string) {
  return /^\/alumnas\/[^/]+(\/(seguimiento|pliegues|alimentacion)(\/[^/]+)?)?$/.test(
    pathname,
  );
}

export function isPlanTemplateDetailPath(pathname: string) {
  return /^\/rutinas\/[^/]+$/.test(pathname);
}

export function isSameAlumnaDetailPath(pathname: string, alumnaId: string) {
  return pathname === `/alumnas/${alumnaId}`;
}

export function getAlumnaDetailTabFromParam(
  tab: string | null,
): AlumnaDetailTab {
  if (tab === "rutina") return "rutina";
  if (tab === "historial") return "historial";
  if (tab === "seguimiento") return "seguimiento";
  if (tab === "alimentacion") return "alimentacion";
  if (tab === "pliegues") return "pliegues";
  return "perfil";
}
