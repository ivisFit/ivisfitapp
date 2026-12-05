import type { Request, Response } from "express";
import { videosSemanaService } from "../services/videos-semana.service.js";
import { getParamId } from "../utils/params.js";

export const videosSemanaController = {
  async list(req: Request, res: Response) {
    const soloActivos =
      req.query.activos === "true" || req.query.soloActivos === "true";
    const items = await videosSemanaService.list(soloActivos);
    res.json(items);
  },

  async getById(req: Request, res: Response) {
    const item = await videosSemanaService.getById(getParamId(req));
    res.json(item);
  },

  async create(req: Request, res: Response) {
    const item = await videosSemanaService.create(req.body);
    res.status(201).json(item);
  },

  async update(req: Request, res: Response) {
    const item = await videosSemanaService.update(getParamId(req), req.body);
    res.json(item);
  },

  async remove(req: Request, res: Response) {
    await videosSemanaService.remove(getParamId(req));
    res.status(204).send();
  },
};