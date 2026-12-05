import { Schema, model, models, type InferSchemaType, type Types } from "mongoose";

const playlistEjercicioSchema = new Schema(
  {
    titulo: { type: String, required: true, unique: true, trim: true },
    orden: { type: Number, default: 0 },
    ejercicioIds: [{ type: Schema.Types.ObjectId, ref: "Ejercicio" }],
  },
  { timestamps: true, collection: "playlists_ejercicio" },
);

playlistEjercicioSchema.index({ orden: 1, titulo: 1 });

export type PlaylistEjercicioDocument = InferSchemaType<
  typeof playlistEjercicioSchema
> & {
  _id: Types.ObjectId;
};

export const PlaylistEjercicio =
  models.PlaylistEjercicio ??
  model<PlaylistEjercicioDocument>("PlaylistEjercicio", playlistEjercicioSchema);