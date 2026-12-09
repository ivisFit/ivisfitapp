import { z } from "zod";
import { objectIdSchema } from "./shared.js";

export const createPlaylistEjercicioSchema = z.object({
  titulo: z.string().trim().min(1),
  orden: z.coerce.number().int().min(0).optional(),
});

export const updatePlaylistEjercicioSchema = createPlaylistEjercicioSchema.partial();

export const reorderPlaylistsEjercicioSchema = z.object({
  ids: z.array(z.string().min(1)).min(1),
});

export const setPlaylistEjerciciosSchema = z.object({
  ejercicioIds: z.array(objectIdSchema),
});

export const deletePlaylistEjercicioSchema = z.object({
  id: objectIdSchema,
});

export type CreatePlaylistEjercicioInput = z.infer<typeof createPlaylistEjercicioSchema>;
export type UpdatePlaylistEjercicioInput = z.infer<typeof updatePlaylistEjercicioSchema>;
export type SetPlaylistEjerciciosInput = z.infer<typeof setPlaylistEjerciciosSchema>;