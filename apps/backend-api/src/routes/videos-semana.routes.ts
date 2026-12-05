import { Router } from "express";
import {
  createVideoSemanaSchema,
  updateVideoSemanaSchema,
} from "@ivisfit/database";
import { videosSemanaController } from "../controllers/videos-semana.controller.js";
import { requireRole } from "../middleware/requireRole.js";
import { validateBody } from "../middleware/validate.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const videosSemanaRouter = Router();

videosSemanaRouter.get("/", asyncHandler(videosSemanaController.list));
videosSemanaRouter.get("/:id", asyncHandler(videosSemanaController.getById));
videosSemanaRouter.post(
  "/",
  requireRole("profe"),
  validateBody(createVideoSemanaSchema),
  asyncHandler(videosSemanaController.create),
);
videosSemanaRouter.patch(
  "/:id",
  requireRole("profe"),
  validateBody(updateVideoSemanaSchema),
  asyncHandler(videosSemanaController.update),
);
videosSemanaRouter.delete(
  "/:id",
  requireRole("profe"),
  asyncHandler(videosSemanaController.remove),
);