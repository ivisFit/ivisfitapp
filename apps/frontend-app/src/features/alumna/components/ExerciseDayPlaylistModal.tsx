"use client";

import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { YoutubePlayer } from "@/components/YoutubePlayer";
import {
  filterEjerciciosConVideo,
  findPlaylistIndexForExerciseId,
} from "@/lib/youtube";

type ExerciseDayPlaylistModalProps = {
  ejercicios: Array<{ id: string; nombre: string; videoUrl: string }>;
  initialExerciseId?: string;
  title?: string;
  onClose: () => void;
};

export function ExerciseDayPlaylistModal({
  ejercicios,
  initialExerciseId,
  title = "Playlist del día",
  onClose,
}: ExerciseDayPlaylistModalProps) {
  const tracks = useMemo(() => filterEjerciciosConVideo(ejercicios), [ejercicios]);
  const [activeIndex, setActiveIndex] = useState(() =>
    findPlaylistIndexForExerciseId(tracks, initialExerciseId),
  );

  useEffect(() => {
    setActiveIndex(findPlaylistIndexForExerciseId(tracks, initialExerciseId));
  }, [initialExerciseId, tracks]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  if (tracks.length === 0 || typeof document === "undefined") {
    return null;
  }

  const activeTrack = tracks[activeIndex] ?? tracks[0];
  const atStart = activeIndex <= 0;
  const atEnd = activeIndex >= tracks.length - 1;

  return createPortal(
    <div className="exercise-playlist routine-video" role="dialog" aria-modal="true">
      <button
        className="routine-video__backdrop"
        type="button"
        aria-label="Cerrar playlist"
        onClick={onClose}
      />
      <article className="exercise-playlist__panel routine-video__panel">
        <header className="routine-video__header">
          <div>
            <span>{title}</span>
            <h3>{activeTrack.nombre}</h3>
            <p className="exercise-playlist__counter">
              {activeIndex + 1} de {tracks.length}
            </p>
            <a
              className="routine-video__external"
              href={activeTrack.watchUrl}
              target="_blank"
              rel="noreferrer"
            >
              Abrir en YouTube
            </a>
          </div>
          <button type="button" onClick={onClose}>
            Cerrar
          </button>
        </header>

        <div className="exercise-playlist__frame routine-video__frame">
          <YoutubePlayer
            key={activeTrack.videoId}
            videoUrl={activeTrack.videoUrl}
            title={activeTrack.nombre}
            fill
            showOpenLink={false}
          />
        </div>

        <nav
          className="exercise-playlist__nav"
          aria-label="Navegación de la playlist"
        >
          <button
            type="button"
            className="exercise-playlist__nav-btn"
            disabled={atStart}
            onClick={() => setActiveIndex((index) => Math.max(0, index - 1))}
          >
            Anterior
          </button>
          <button
            type="button"
            className="exercise-playlist__nav-btn exercise-playlist__nav-btn--primary"
            disabled={atEnd}
            onClick={() =>
              setActiveIndex((index) => Math.min(tracks.length - 1, index + 1))
            }
          >
            Siguiente
          </button>
        </nav>

        <ol className="exercise-playlist__tracks" aria-label="Videos del día">
          {tracks.map((track, index) => (
            <li key={`${track.id}-${track.videoId}`}>
              <button
                type="button"
                className={
                  index === activeIndex
                    ? "exercise-playlist__track is-active"
                    : "exercise-playlist__track"
                }
                aria-current={index === activeIndex ? "true" : undefined}
                onClick={() => setActiveIndex(index)}
              >
                <span className="exercise-playlist__track-index">{index + 1}</span>
                <span className="exercise-playlist__track-name">{track.nombre}</span>
              </button>
            </li>
          ))}
        </ol>
      </article>
    </div>,
    document.body,
  );
}