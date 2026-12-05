import { z } from "zod";
import { youtubeUrlSchema } from "./ejercicio.schema.js";

export const createVideoSemanaSchema = z.object({
  titulo: z.string().trim().min(1),
  videoUrl: youtubeUrlSchema,
  activo: z.boolean().optional(),
});

export const updateVideoSemanaSchema = createVideoSemanaSchema.partial();

export type CreateVideoSemanaInput = z.infer<typeof createVideoSemanaSchema>;
export type UpdateVideoSemanaInput = z.infer<typeof updateVideoSemanaSchema>;