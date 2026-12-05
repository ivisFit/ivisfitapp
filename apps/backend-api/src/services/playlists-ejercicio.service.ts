import {
  Ejercicio,
  PlaylistEjercicio,
  type CreatePlaylistEjercicioInput,
  type UpdatePlaylistEjercicioInput,
} from "@ivisfit/database";
import { AppError, assertFound, isDuplicateKeyError } from "../utils/errors.js";
import { assertValidObjectId, serializeMongoId } from "../utils/params.js";

function serializePlaylist(doc: {
  _id: unknown;
  id?: unknown;
  titulo: string;
  orden?: number | null;
  ejercicioIds?: unknown[];
}) {
  const id = serializeMongoId(doc._id, doc.id);
  return {
    id,
    _id: id,
    titulo: doc.titulo,
    orden: doc.orden ?? 0,
    ejercicioIds: (doc.ejercicioIds ?? []).map((ejId) => String(ejId)),
  };
}

async function getNextOrden() {
  const latest = await PlaylistEjercicio.findOne().sort({ orden: -1 }).select("orden");
  return (latest?.orden ?? -1) + 1;
}

export const playlistsEjercicioService = {
  async list() {
    const rows = await PlaylistEjercicio.find().sort({ orden: 1, titulo: 1 });
    return rows.map(serializePlaylist);
  },

  async getById(id: string) {
    assertValidObjectId(id);
    const row = await PlaylistEjercicio.findById(id);
    return serializePlaylist(assertFound(row, "Playlist no encontrada"));
  },

  async create(data: CreatePlaylistEjercicioInput) {
    const orden = data.orden !== undefined ? data.orden : await getNextOrden();
    try {
      const row = await PlaylistEjercicio.create({ ...data, orden, ejercicioIds: [] });
      return serializePlaylist(row);
    } catch (error) {
      if (isDuplicateKeyError(error)) {
        throw new AppError(409, "Ya existe una playlist con ese título");
      }
      throw error;
    }
  },

  async update(id: string, data: UpdatePlaylistEjercicioInput) {
    assertValidObjectId(id);
    try {
      const row = await PlaylistEjercicio.findByIdAndUpdate(id, data, {
        new: true,
        runValidators: true,
      });
      return serializePlaylist(assertFound(row, "Playlist no encontrada"));
    } catch (error) {
      if (isDuplicateKeyError(error)) {
        throw new AppError(409, "Ya existe una playlist con ese título");
      }
      throw error;
    }
  },

  async remove(id: string) {
    assertValidObjectId(id);
    const row = await PlaylistEjercicio.findByIdAndDelete(id);
    return assertFound(row, "Playlist no encontrada");
  },

  async reorder(ids: string[]) {
    const uniqueIds = [...new Set(ids)];
    for (const id of uniqueIds) assertValidObjectId(id);

    await Promise.all(
      uniqueIds.map((id, index) =>
        PlaylistEjercicio.findByIdAndUpdate(id, { orden: index }),
      ),
    );
    return this.list();
  },

  async setEjercicios(playlistId: string, ejercicioIds: string[]) {
    assertValidObjectId(playlistId);
    for (const id of ejercicioIds) assertValidObjectId(id);

    const row = await PlaylistEjercicio.findByIdAndUpdate(
      playlistId,
      { ejercicioIds },
      { new: true, runValidators: true },
    );
    return serializePlaylist(assertFound(row, "Playlist no encontrada"));
  },

  async syncEjercicioPlaylists(ejercicioId: string, playlistIds: string[]) {
    assertValidObjectId(ejercicioId);
    for (const id of playlistIds) assertValidObjectId(id);

    const ejId = ejercicioId;
    await PlaylistEjercicio.updateMany(
      { ejercicioIds: ejId },
      { $pull: { ejercicioIds: ejId } },
    );
    if (playlistIds.length > 0) {
      await PlaylistEjercicio.updateMany(
        { _id: { $in: playlistIds } },
        { $addToSet: { ejercicioIds: ejId } },
      );
    }
  },

  async getReemplazosForEjercicio(ejercicioId: string) {
    assertValidObjectId(ejercicioId);
    const playlists = await PlaylistEjercicio.find({
      ejercicioIds: ejercicioId,
    }).select("titulo ejercicioIds");

    if (playlists.length === 0) {
      return { grupos: [] as Array<{ playlistTitulo: string; ejercicios: unknown[] }> };
    }

    const replacementIds = new Set<string>();
    for (const pl of playlists) {
      for (const id of pl.ejercicioIds ?? []) {
        const sid = String(id);
        if (sid !== ejercicioId) replacementIds.add(sid);
      }
    }

    const ejercicios = await Ejercicio.find({
      _id: { $in: [...replacementIds] },
    }).select("nombre videoUrl descripcion");
    const byId = new Map(
      ejercicios.map((ej) => {
        const id = String(ej._id);
        return [
          id,
          {
            id,
            nombre: ej.nombre,
            videoUrl: ej.videoUrl,
            descripcion: ej.descripcion ?? "",
          },
        ] as const;
      }),
    );

    const grupos = playlists.map((pl) => ({
      playlistTitulo: pl.titulo,
      ejercicios: (pl.ejercicioIds ?? [])
        .map((id: unknown) => String(id))
        .filter((id: string) => id !== ejercicioId && byId.has(id))
        .map((id: string) => byId.get(id)!),
    }));

    return { grupos };
  },
};