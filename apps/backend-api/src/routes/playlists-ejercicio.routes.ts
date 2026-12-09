import { Router } from "express";
import {
  createPlaylistEjercicioSchema,
  deletePlaylistEjercicioSchema,
  reorderPlaylistsEjercicioSchema,
  setPlaylistEjerciciosSchema,
  updatePlaylistEjercicioSchema,
} from "@ivisfit/database";
import { playlistsEjercicioController } from "../controllers/playlists-ejercicio.controller.js";
import { requireRole } from "../middleware/requireRole.js";
import { validateBody } from "../middleware/validate.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const playlistsEjercicioRouter = Router();

playlistsEjercicioRouter.get("/", asyncHandler(playlistsEjercicioController.list));
playlistsEjercicioRouter.get("/:id", asyncHandler(playlistsEjercicioController.getById));
playlistsEjercicioRouter.post(
  "/eliminar",
  requireRole("profe"),
  validateBody(deletePlaylistEjercicioSchema),
  asyncHandler(playlistsEjercicioController.removeByBody),
);
playlistsEjercicioRouter.post(
  "/",
  requireRole("profe"),
  validateBody(createPlaylistEjercicioSchema),
  asyncHandler(playlistsEjercicioController.create),
);
playlistsEjercicioRouter.patch(
  "/reordenar",
  requireRole("profe"),
  validateBody(reorderPlaylistsEjercicioSchema),
  asyncHandler(playlistsEjercicioController.reorder),
);
playlistsEjercicioRouter.patch(
  "/:id",
  requireRole("profe"),
  validateBody(updatePlaylistEjercicioSchema),
  asyncHandler(playlistsEjercicioController.update),
);
playlistsEjercicioRouter.patch(
  "/:id/ejercicios",
  requireRole("profe"),
  validateBody(setPlaylistEjerciciosSchema),
  asyncHandler(playlistsEjercicioController.setEjercicios),
);
playlistsEjercicioRouter.post(
  "/:id/eliminar",
  requireRole("profe"),
  asyncHandler(playlistsEjercicioController.remove),
);
playlistsEjercicioRouter.delete(
  "/:id",
  requireRole("profe"),
  asyncHandler(playlistsEjercicioController.remove),
);