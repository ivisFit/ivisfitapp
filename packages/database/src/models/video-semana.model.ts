import { Schema, model, models, type InferSchemaType, type Types } from "mongoose";

const videoSemanaSchema = new Schema(
  {
    titulo: { type: String, required: true, trim: true },
    videoUrl: { type: String, required: true, trim: true },
    activo: { type: Boolean, default: true },
  },
  { timestamps: true, collection: "videos_semana" },
);

videoSemanaSchema.index({ activo: 1, titulo: 1 });

export type VideoSemanaDocument = InferSchemaType<typeof videoSemanaSchema> & {
  _id: Types.ObjectId;
};

export const VideoSemana =
  models.VideoSemana ?? model<VideoSemanaDocument>("VideoSemana", videoSemanaSchema);