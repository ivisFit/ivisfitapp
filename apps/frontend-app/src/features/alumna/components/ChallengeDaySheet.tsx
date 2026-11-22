"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ExerciseWeightLog } from "@/features/alumna/components/ExerciseWeightLog";
import {
  useHistoricoPesos,
  useLogsPesos,
} from "@/features/alumna/hooks/useLogsPesos";
import { useRutinaProgreso } from "@/features/alumna/hooks/useRutinaProgreso";
import type {
  RutinaProgresoRecord,
  UpsertRutinaProgresoPayload,
} from "@/features/alumna/types/rutina-progreso";
import { useDayCloseConfirm } from "@/features/alumna/hooks/useDayCloseConfirm";
import { useSaveLogPeso } from "@/features/alumna/hooks/useSaveLogPeso";
import { VideoPlayIcon } from "@/components/icons/exercise-action-icons";
import { YoutubePlayer } from "@/components/YoutubePlayer";
import { DayIntroMedia } from "@/features/alumna/components/DayIntroMedia";
import { ExerciseDayPlaylistModal } from "@/features/alumna/components/ExerciseDayPlaylistModal";
import type { ChallengeDay, DayStoryStep } from "@/features/alumna/lib/rutina-day";
import type { RutinaDetail, RutinaEjercicio } from "@/features/alumna/types/rutina";
import { formatSeriesReps } from "@/lib/rutina-reps";
import {
  filterEjerciciosConVideo,
  getYoutubeEmbedUrl,
  getYoutubeWatchUrl,
} from "@/lib/youtube";
import {
  buildDayStorySequence,
  formatDescanso,
  resolveDayInfoForPlanDayNumber,
} from "@/features/alumna/lib/rutina-day";
import { isPlanExerciseDone } from "@/features/alumna/lib/rutina-day-progress";

export type SheetContainment = "viewport" | "fullscreen";

function sheetStoryLabel(kind: DayStoryStep["kind"]): string {
  switch (kind) {
    case "weekIntro":
      return "Presentación de la semana";
    case "dayIntro":
      return "Presentación del día";
    case "dayRoster":
      return "Resumen del día";
    case "dayOutro":
      return "Cierre del día";
    case "weekOutro":
      return "Cierre de la semana";
    default:
      return "Video";
  }
}

type ChallengeDaySheetProps = {
  day: ChallengeDay | null;
  rutinaId: string;
  rutina?: RutinaDetail;
  onClose: () => void;
  containment?: SheetContainment;
  getDayProgreso?: (
    dateKey: string,
    numeroSemana?: number,
    nombreDia?: string,
  ) => RutinaProgresoRecord | undefined;
  upsertProgreso?: (
    payload: UpsertRutinaProgresoPayload,
  ) => Promise<RutinaProgresoRecord>;
  onFinishDay?: (day: ChallengeDay) => void;
  onSkipDay?: (day: ChallengeDay) => void;
};

function formatCompletedOnLabel(dateKey: string): string {
  const [year, month, day] = dateKey.split("-").map(Number);
  if (!year || !month || !day) return dateKey;
  return new Date(year, month - 1, day).toLocaleDateString("es-UY", {
    day: "numeric",
    month: "long",
  });
}

export function ChallengeDaySheet({
  day,
  rutinaId,
  rutina,
  onClose,
  containment = "fullscreen",
  getDayProgreso: getDayProgresoProp,
  upsertProgreso: upsertProgresoProp,
  onFinishDay,
  onSkipDay,
}: ChallengeDaySheetProps) {
  const isContained = containment === "viewport";
  const [selectedExercise, setSelectedExercise] = useState<RutinaEjercicio | null>(
    null,
  );
  const [playlistOpen, setPlaylistOpen] = useState(false);
  const selectedExerciseRef = useRef(selectedExercise);
  selectedExerciseRef.current = selectedExercise;
  const playlistOpenRef = useRef(playlistOpen);
  playlistOpenRef.current = playlistOpen;
  const progressFromHook = useRutinaProgreso(
    rutinaId,
    rutina ?? null,
    day !== null && (!getDayProgresoProp || !upsertProgresoProp),
  );
  const getDayProgreso = getDayProgresoProp ?? progressFromHook.getDayProgreso;
  const upsertProgreso = upsertProgresoProp ?? progressFromHook.upsertProgreso;
  const readOnlyPreview = day?.state === "locked";
  const canLogWeights = Boolean(
    day &&
      !readOnlyPreview &&
      day.state !== "locked" &&
      day.numeroSemana &&
      day.nombreDia?.trim(),
  );
  const { logsByEjercicioId } = useLogsPesos({
    rutinaId,
    semana: day?.numeroSemana,
    dia: day?.nombreDia,
    enabled: canLogWeights,
  });
  const { logsByEjercicioId: historicoByEjercicioId } = useHistoricoPesos({
    rutinaId,
    semana: day?.numeroSemana,
    dia: day?.nombreDia,
    enabled: canLogWeights,
  });
  const { scheduleSave, getStatus } = useSaveLogPeso();
  const { confirmSkip } = useDayCloseConfirm();

  const dayProgreso = day
    ? getDayProgreso(day.dateKey, day.numeroSemana, day.nombreDia)
    : undefined;
  const completedIds = useMemo(
    () => new Set(dayProgreso?.ejerciciosCompletados ?? []),
    [dayProgreso],
  );
  const storySequence = useMemo(() => {
    if (!rutina || !day) return [];
    const dayInfo = resolveDayInfoForPlanDayNumber(rutina, day.dayNumber);
    if (!dayInfo) return [];
    return buildDayStorySequence(rutina, dayInfo).filter(
      (step) => step.kind !== "dayRoster",
    );
  }, [day, rutina]);
  const introSteps = storySequence.filter(
    (step): step is Extract<DayStoryStep, { kind: "weekIntro" | "dayIntro" }> =>
      step.kind === "weekIntro" || step.kind === "dayIntro",
  );
  const outroSteps = storySequence.filter(
    (step): step is Extract<DayStoryStep, { kind: "dayOutro" | "weekOutro" }> =>
      step.kind === "dayOutro" || step.kind === "weekOutro",
  );
  const playlistTracks = useMemo(
    () => (day ? filterEjerciciosConVideo(day.ejercicios) : []),
    [day],
  );
  const hasPlaylistVideos = playlistTracks.length > 0;

  useEffect(() => {
    if (!day) {
      setSelectedExercise(null);
      setPlaylistOpen(false);
    }
  }, [day]);

  useEffect(() => {
    if (!day || isContained) return;

    const root = document.documentElement;
    const appContent = document.querySelector<HTMLElement>(
      ".app-shell--alumna .app-content, .app-shell--profe .app-content",
    );
    const previousAppOverflow = appContent?.style.overflow ?? "";

    root.classList.add("challenge-sheet-open");
    if (appContent) appContent.style.overflow = "hidden";

    return () => {
      root.classList.remove("challenge-sheet-open");
      if (appContent) appContent.style.overflow = previousAppOverflow;
    };
  }, [day, isContained]);

  useEffect(() => {
    if (!day || isContained) return;

    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      if (playlistOpenRef.current) {
        setPlaylistOpen(false);
        return;
      }
      if (selectedExerciseRef.current) {
        setSelectedExercise(null);
        return;
      }
      onClose();
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [day, isContained, onClose]);

  if (!day) return null;

  const activeDay = day;

  const dayIsDone = Boolean(
    dayProgreso?.diaCompletado && !dayProgreso?.diaOmitido,
  );
  const completedOnOtherDay =
    dayIsDone &&
    Boolean(dayProgreso?.fechaCompletado) &&
    dayProgreso?.fechaCompletado !== day.dateKey;
  const dayHasSlot = Boolean(day.numeroSemana && day.nombreDia?.trim());
  const allExercisesCompleted =
    day.ejercicios.length === 0 ||
    day.ejercicios.every((ejercicio) =>
      isPlanExerciseDone(ejercicio, completedIds, logsByEjercicioId),
    );
  const canCloseDay =
    day.state !== "locked" && !dayIsDone && dayHasSlot;
  const canFinishDay = canCloseDay && Boolean(onFinishDay);
  const canSkipDay = Boolean(onSkipDay) && canCloseDay;

  const dayLabel = activeDay.title?.trim() || activeDay.nombreDia?.trim() || "Este día";

  async function handleSkipDay() {
    if (!canSkipDay || !onSkipDay) return;
    const confirmed = await confirmSkip(dayLabel);
    if (confirmed) onSkipDay(activeDay);
  }

  function handleFinishDay() {
    if (!canFinishDay) return;
    onFinishDay?.(activeDay);
  }

  const selectedExerciseEmbedUrl = selectedExercise?.videoUrl
    ? getYoutubeEmbedUrl(selectedExercise.videoUrl)
    : null;
  const selectedExerciseWatchUrl = selectedExercise?.videoUrl
    ? getYoutubeWatchUrl(selectedExercise.videoUrl)
    : null;

  async function saveExerciseCompletion(
    ejercicioIds: string[],
    diaCompletado: boolean,
  ) {
    if (!day?.numeroSemana || !day.nombreDia) return;
    await upsertProgreso({
      rutinaId,
      dateKey: day.dateKey,
      numeroSemana: day.numeroSemana,
      nombreDia: day.nombreDia,
      ejerciciosCompletados: ejercicioIds,
      diaCompletado,
    });
  }

  async function toggleCompleted(ejercicioId: string) {
    if (!day?.numeroSemana || !day.nombreDia || readOnlyPreview) return;

    const current = [
      ...(getDayProgreso(day.dateKey, day.numeroSemana, day.nombreDia)
        ?.ejerciciosCompletados ?? []),
    ];
    const next = current.includes(ejercicioId)
      ? current.filter((id) => id !== ejercicioId)
      : [...current, ejercicioId];

    await saveExerciseCompletion(
      next,
      getDayProgreso(day.dateKey, day.numeroSemana, day.nombreDia)?.diaCompletado ??
        false,
    );
  }

  async function markCompleted(ejercicioId: string) {
    if (!day?.numeroSemana || !day.nombreDia || readOnlyPreview) return;
    const current = [
      ...(getDayProgreso(day.dateKey, day.numeroSemana, day.nombreDia)
        ?.ejerciciosCompletados ?? []),
    ];
    if (current.includes(ejercicioId)) return;
    await saveExerciseCompletion(
      [...current, ejercicioId],
      getDayProgreso(day.dateKey, day.numeroSemana, day.nombreDia)?.diaCompletado ??
        false,
    );
  }

  const exerciseVideoOverlay =
    selectedExercise && selectedExerciseEmbedUrl ? (
      <div
        className={`challenge-exercise-video${
          isContained ? " challenge-exercise-video--contained" : ""
        }`}
        role="dialog"
        aria-modal="true"
      >
        <button
          className="challenge-exercise-video__backdrop"
          type="button"
          aria-label="Cerrar video"
          onClick={() => setSelectedExercise(null)}
        />
        <article className="challenge-exercise-video__panel">
          <div className="challenge-exercise-video__header">
            <div>
              <span>Video del ejercicio</span>
              <h3>{selectedExercise.nombre}</h3>
              {selectedExerciseWatchUrl ? (
                <a
                  className="challenge-exercise-video__external"
                  href={selectedExerciseWatchUrl}
                  target="_blank"
                  rel="noreferrer"
                >
                  Abrir en YouTube
                </a>
              ) : null}
            </div>
            <button type="button" onClick={() => setSelectedExercise(null)}>
              Cerrar
            </button>
          </div>
          <div className="challenge-exercise-video__frame">
            <YoutubePlayer
              videoUrl={selectedExercise.videoUrl}
              title={selectedExercise.nombre}
              fill
              showOpenLink={false}
            />
          </div>
        </article>
      </div>
    ) : null;

  const content = (
    <div
      className={`challenge-sheet${isContained ? " challenge-sheet--contained" : ""}`}
      role="dialog"
      aria-modal="true"
    >
      <button
        className="challenge-sheet__backdrop"
        type="button"
        aria-label="Cerrar detalle del día"
        onClick={onClose}
      />
      <article className="challenge-sheet__panel">
        <div className="challenge-sheet__handle" aria-hidden="true" />
        <div className="challenge-sheet__header">
          <div>
            <span>Día {day.dayNumber}</span>
            <h3>{day.title}</h3>
            {completedOnOtherDay && dayProgreso?.fechaCompletado ? (
              <p className="challenge-sheet__completed-note">
                Completado el {formatCompletedOnLabel(dayProgreso.fechaCompletado)}
              </p>
            ) : null}
          </div>
          <button type="button" onClick={onClose}>
            Cerrar
          </button>
        </div>
        <div className="challenge-sheet__scroll">
          {introSteps.map((step) => (
            <section key={step.kind} className="challenge-sheet__story-block">
              <p className="challenge-sheet__story-label">
                {sheetStoryLabel(step.kind)}
              </p>
              <DayIntroMedia
                media={step.media}
                variant="sheet"
                title={sheetStoryLabel(step.kind)}
              />
            </section>
          ))}
          {introSteps.length === 0 && (day.media || day.thumbnail) ? (
            <section className="challenge-sheet__story-block">
              <p className="challenge-sheet__story-label">Presentación del día</p>
              <DayIntroMedia
                media={day.media ?? day.thumbnail}
                variant="sheet"
                title="Presentación del día"
              />
            </section>
          ) : null}
          <div className="challenge-sheet__body">
            <div className="challenge-sheet__tags">
              {(day.tags ?? []).map((tag) => (
                <span key={tag}>{tag}</span>
              ))}
            </div>

            {day.comentario ? (
              <div className="challenge-sheet__day-note">
                <p className="challenge-sheet__day-note-label">
                  Indicaciones del día
                </p>
                <p className="challenge-sheet__day-note-text">{day.comentario}</p>
              </div>
            ) : null}

            {readOnlyPreview ? (
              <p className="challenge-sheet__preview-note">
                Vista previa. Este día todavía no está disponible para entrenar.
              </p>
            ) : null}

            {!readOnlyPreview && hasPlaylistVideos ? (
              <button
                type="button"
                className="challenge-sheet__playlist-btn"
                onClick={() => {
                  setSelectedExercise(null);
                  setPlaylistOpen(true);
                }}
              >
                Ver playlist del día
              </button>
            ) : null}

            {day.ejercicios.length > 0 ? (
              <ul className="challenge-sheet__exercises">
                {day.ejercicios.map((ejercicio, index) => {
                  const isCompleted = isPlanExerciseDone(
                    ejercicio,
                    completedIds,
                    logsByEjercicioId,
                  );
                  const embedUrl = getYoutubeEmbedUrl(ejercicio.videoUrl);
                  const exerciseKey = `${ejercicio.id}-${index}`;
                  const registraCheck = ejercicio.registro === "check";

                  return (
                    <li
                      className={isCompleted ? "is-completed" : ""}
                      key={exerciseKey}
                    >
                      <div className="challenge-sheet__exercise-row">
                        {registraCheck ? (
                          <button
                            className="challenge-sheet__check"
                            type="button"
                            aria-pressed={isCompleted}
                            disabled={readOnlyPreview}
                            aria-label={
                              isCompleted
                                ? `Marcar ${ejercicio.nombre} como pendiente`
                                : `Marcar ${ejercicio.nombre} como cumplido`
                            }
                            onClick={() => void toggleCompleted(ejercicio.id)}
                          >
                            {isCompleted ? "✓" : ""}
                          </button>
                        ) : null}
                        <div className="challenge-sheet__exercise-copy">
                          <strong>{ejercicio.nombre}</strong>
                          <span>
                            Descanso {formatDescanso(ejercicio.descansoSegundos)} ·{" "}
                            {formatSeriesReps(
                              ejercicio.series,
                              ejercicio.repeticiones,
                              ejercicio.repeticionesPorSerie,
                              "x",
                              ejercicio.unidad,
                            )}
                          </span>
                        </div>
                        <div className="challenge-sheet__exercise-actions">
                          {embedUrl ? (
                            <button
                              className="challenge-sheet__video-button alumna-action-btn"
                              type="button"
                              aria-label={`Ver video de ${ejercicio.nombre}`}
                              onClick={() => setSelectedExercise(ejercicio)}
                            >
                              <span className="alumna-action-btn__icon" aria-hidden>
                                <VideoPlayIcon size={18} />
                              </span>
                              <span className="alumna-action-btn__label">Ver video</span>
                            </button>
                          ) : ejercicio.videoUrl ? (
                            <a
                              className="challenge-sheet__video-link"
                              href={ejercicio.videoUrl}
                              target="_blank"
                              rel="noreferrer"
                            >
                              Abrir video
                            </a>
                          ) : null}
                        </div>
                      </div>

                      {canLogWeights &&
                      !registraCheck &&
                      day.numeroSemana &&
                      day.nombreDia ? (
                        <ExerciseWeightLog
                          ejercicio={ejercicio}
                          rutinaId={rutinaId}
                          semana={day.numeroSemana}
                          dia={day.nombreDia}
                          initialPesos={logsByEjercicioId[ejercicio.id]}
                          historicoPesos={historicoByEjercicioId[ejercicio.id]}
                          saveStatus={getStatus(ejercicio.id)}
                          variant="sheet"
                          onPesosChange={(payload) => {
                            scheduleSave(payload);
                            void markCompleted(payload.ejercicioId);
                          }}
                        />
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="challenge-sheet__empty">
                Este día queda reservado para sumar contenido.
              </p>
            )}

            {dayIsDone ? (
              <p className="challenge-sheet__completed-note">Día completado</p>
            ) : null}

            {canFinishDay || canSkipDay ? (
              <div className="challenge-sheet__skip">
                {canFinishDay ? (
                  <button
                    type="button"
                    className="btn btn--primary challenge-sheet__finish-btn"
                    onClick={handleFinishDay}
                  >
                    {allExercisesCompleted
                      ? "Finalizar día"
                      : "Marcar como completado"}
                  </button>
                ) : null}
                {canSkipDay ? (
                  <button
                    type="button"
                    className="btn btn--ghost challenge-sheet__skip-btn"
                    onClick={handleSkipDay}
                  >
                    No entrené este día
                  </button>
                ) : null}
              </div>
            ) : null}

            {outroSteps.length > 0
              ? outroSteps.map((step) => (
                  <section key={step.kind} className="challenge-sheet__story-block">
                    <p className="challenge-sheet__story-label">
                      {sheetStoryLabel(step.kind)}
                    </p>
                    <DayIntroMedia
                      media={step.media}
                      variant="sheet"
                      title={sheetStoryLabel(step.kind)}
                    />
                  </section>
                ))
              : (
                <>
                  {day.farewellMedia ? (
                    <section className="challenge-sheet__story-block">
                      <p className="challenge-sheet__story-label">Cierre del día</p>
                      <DayIntroMedia
                        media={day.farewellMedia}
                        variant="sheet"
                        title="Cierre del día"
                      />
                    </section>
                  ) : null}
                  {day.weekFarewellMedia ? (
                    <section className="challenge-sheet__story-block">
                      <p className="challenge-sheet__story-label">
                        Cierre de la semana
                      </p>
                      <DayIntroMedia
                        media={day.weekFarewellMedia}
                        variant="sheet"
                        title="Cierre de la semana"
                      />
                    </section>
                  ) : null}
                </>
              )}
          </div>
        </div>
      </article>
    </div>
  );

  const playlistModal =
    playlistOpen && day ? (
      <ExerciseDayPlaylistModal
        ejercicios={day.ejercicios}
        onClose={() => setPlaylistOpen(false)}
      />
    ) : null;

  if (isContained) {
    return (
      <>
        {content}
        {exerciseVideoOverlay}
        {playlistModal}
      </>
    );
  }

  return (
    <>
      {createPortal(content, document.body)}
      {exerciseVideoOverlay && typeof document !== "undefined"
        ? createPortal(exerciseVideoOverlay, document.body)
        : null}
      {playlistModal}
    </>
  );
}
