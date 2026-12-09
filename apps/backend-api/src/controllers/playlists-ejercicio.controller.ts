import type { Request, Response } from "express";
import { playlistsEjercicioService } from "../services/playlists-ejercicio.service.js";
import { getParamId } from "../utils/params.js";

export const playlistsEjercicioController = {
  async list(_req: Request, res: Response) {
    const items = await playlistsEjercicioService.list();
    res.json(items);
  },

  async getById(req: Request, res: Response) {
    const item = await playlistsEjercicioService.getById(getParamId(req));
    res.json(item);
  },

  async create(req: Request, res: Response) {
    const item = await playlistsEjercicioService.create(req.body);
    res.status(201).json(item);
  },

  async update(req: Request, res: Response) {
    const item = await playlistsEjercicioService.update(getParamId(req), req.body);
    res.json(item);
  },

  async remove(req: Request, res: Response) {
    await playlistsEjercicioService.remove(getParamId(req));
    res.status(204).send();
  },

  async removeByBody(req: Request, res: Response) {
    const { id } = req.body as { id: string };
    await playlistsEjercicioService.remove(id);
    res.status(204).send();
  },

  async reorder(req: Request, res: Response) {
    const { ids } = req.body as { ids: string[] };
    const items = await playlistsEjercicioService.reorder(ids);
    res.json(items);
  },

  async setEjercicios(req: Request, res: Response) {
    const { ejercicioIds } = req.body as { ejercicioIds: string[] };
    const item = await playlistsEjercicioService.setEjercicios(
      getParamId(req),
      ejercicioIds,
    );
    res.json(item);
  },
};