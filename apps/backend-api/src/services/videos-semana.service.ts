import {
  VideoSemana,
  type CreateVideoSemanaInput,
  type UpdateVideoSemanaInput,
} from "@ivisfit/database";
import { assertFound } from "../utils/errors.js";
import { assertValidObjectId, serializeMongoId } from "../utils/params.js";

function serialize(doc: {
  _id: unknown;
  id?: unknown;
  titulo: string;
  videoUrl: string;
  activo?: boolean | null;
}) {
  const id = serializeMongoId(doc._id, doc.id);
  return {
    id,
    _id: id,
    titulo: doc.titulo,
    videoUrl: doc.videoUrl,
    activo: doc.activo !== false,
  };
}

export const videosSemanaService = {
  async list(soloActivos = false) {
    const filter = soloActivos ? { activo: true } : {};
    const rows = await VideoSemana.find(filter).sort({ titulo: 1 });
    return rows.map(serialize);
  },

  async getById(id: string) {
    assertValidObjectId(id);
    const row = await VideoSemana.findById(id);
    return serialize(assertFound(row, "Video no encontrado"));
  },

  async create(data: CreateVideoSemanaInput) {
    const row = await VideoSemana.create({
      ...data,
      activo: data.activo ?? true,
    });
    return serialize(row);
  },

  async update(id: string, data: UpdateVideoSemanaInput) {
    assertValidObjectId(id);
    const row = await VideoSemana.findByIdAndUpdate(id, data, {
      new: true,
      runValidators: true,
    });
    return serialize(assertFound(row, "Video no encontrado"));
  },

  async remove(id: string) {
    assertValidObjectId(id);
    const row = await VideoSemana.findByIdAndDelete(id);
    return assertFound(row, "Video no encontrado");
  },
};