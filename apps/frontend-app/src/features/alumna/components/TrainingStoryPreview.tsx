"use client";

import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { VideoPlayIcon, RestTimerIcon } from "@/components/icons/exercise-action-icons";
import { YoutubePlayer } from "@/components/YoutubePlayer";
import { DayIntroMedia } from "@/features/alumna/components/DayIntroMedia";
import { ExerciseDayPlaylistModal } from "@/features/alumna/components/ExerciseDayPlaylistModal";
import { ExerciseWeightLog } from "@/features/alumna/components/ExerciseWeightLog";
import { SustitucionEjercicioFlow } from "@/features/alumna/components/SustitucionEjercicioFlow";
import { RestTimerModal } from "@/features/alumna/components/RestTimerModal";
import {
  useHistoricoPesos,
  useLogsPesos,
} from "@/features/alumna/hooks/useLogsPesos";
import { useDayCloseConfirm } from "@/features/alumna/hooks/useDayCloseConfirm";
import { useSaveLogPeso } from "@/features/alumna/hooks/useSaveLogPeso";
import { useRutinaProgreso } from "@/features/alumna/hooks/useRutinaProgreso";
import type { UpsertRutinaProgresoPayload } from "@/features/alumna/types/rutina-progreso";
import {
  buildDayStorySequence,
  formatDescanso,
  type DayStoryStep,
} from "@/features/alumna/lib/rutina-day";
import {
  filterEjerciciosConVideo,
  getYoutubeEmbedUrl,
  getYoutubeThumbnailUrl,
  getYoutubeWatchUrl,
} from "@/lib/youtube";
import type { RutinaDay } from "@/features/alumna/lib/rutina-day";
import type { RutinaDetail, RutinaMediaAsset } from "@/features/alumna/types/rutina";
import {
  formatSeriesReps,
  normalizeUnidad,
  prescriptionForSerie,
} from "@/lib/rutina-reps";
import { isPlanExerciseDone } from "@/features/alumna/lib/rutina-day-progress";

import type { RutinaProgresoRecord } from "@/features/alumna/types/rutina-progreso";

type TrainingStoryPreviewProps = {
  rutina: RutinaDetail;
  dayInfo: RutinaDay;
  dayDateKey: string;
  isDayCompleted: boolean;
  onFinishDay: () => void;
  onSkipDay?: () => void;
  getDayProgreso?: (
    dateKey: string,
    numeroSemana?: number,
    nombreDia?: string,
  ) => RutinaProgresoRecord | undefined;
  upsertProgreso?: (
    payload: UpsertRutinaProgresoPayload,
  ) => Promise<RutinaProgresoRecord>;
};

function StoryPlaceholder() {
  return (
    <div className="training-story__placeholder" aria-hidden="true">
      <span />
      <span />
      <span />
    </div>
  );
}

function StoryBackground({ media }: { media?: RutinaMediaAsset }) {
  const thumbUrl = media ? getYoutubeThumbnailUrl(media.url) : null;
  const [thumbFailed, setThumbFailed] = useState(false);

  useEffect(() => {
    setThumbFailed(false);
  }, [media?.url]);

  if (!media) {
    return <StoryPlaceholder />;
  }

  if (thumbUrl && !thumbFailed) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        className="training-story__media"
        src={thumbUrl}
        alt=""
        onError={() => setThumbFailed(true)}
      />
    );
  }

  if (thumbUrl) {
    return <StoryPlaceholder />;
  }

  if (media.type === "video") {
    return (
      <video
        className="training-story__media"
        src={media.url}
        poster={media.posterUrl}
        autoPlay
        muted
        loop
        playsInline
      />
    );
  }

  return (
    <img
      className="training-story__media"
      src={media.url}
      alt={media.alt ?? ""}
      loading="lazy"
    />
  );
}

function getExerciseKey(ejercicioId: string): string {
  return ejercicioId || "ejercicio";
}

function isIntroStep(step: DayStoryStep | undefined): boolean {
  return step?.kind === "weekIntro" || step?.kind === "dayIntro";
}

function isRosterStep(step: DayStoryStep | undefined): boolean {
  return step?.kind === "dayRoster";
}

function isOutroStep(step: DayStoryStep | undefined): boolean {
  return step?.kind === "dayOutro" || step?.kind === "weekOutro";
}

function storyStepLabel(step: DayStoryStep): string {
  switch (step.kind) {
    case "weekIntro":
      return "Introducción de la semana";
    case "dayIntro":
      return "Introducción del día";
    case "dayRoster":
      return "Resumen del día";
    case "exercise":
      return `Ejercicio ${step.index + 1}`;
    case "dayOutro":
      return "Despedida del día";
    case "weekOutro":
      return "Despedida de la semana";
  }
}

function storyStepCopy(
  step: DayStoryStep,
  completedCount: number,
  totalExercises: number,
): string {
  switch (step.kind) {
    case "weekIntro":
      return "Mirá el mensaje de la semana antes de empezar.";
    case "dayIntro":
      return "Mirá el mensaje del día antes de empezar.";
    case "dayRoster":
      return "Mirá los ejercicios de hoy antes de empezar.";
    case "dayOutro":
      return `Completaste ${completedCount} de ${totalExercises} ejercicios. Cerrá el día con este mensaje.`;
    case "weekOutro":
      return "Cerrá la semana con este mensaje.";
    default:
      return "";
  }
}

export function TrainingStoryPreview({
  rutina,
  dayInfo,
  dayDateKey,
  isDayCompleted,
  onFinishDay,
  onSkipDay,
  getDayProgreso: getDayProgresoProp,
  upsertProgreso: upsertProgresoProp,
}: TrainingStoryPreviewProps) {
  const sequence = useMemo(
    () => buildDayStorySequence(rutina, dayInfo),
    [dayInfo, rutina],
  );
  const [stepIndex, setStepIndex] = useState(0);
  const [selectedVideoKey, setSelectedVideoKey] = useState<string | null>(null);
  const [reemplazoDisplay, setReemplazoDisplay] = useState<
    Record<string, { nombre: string; videoUrl: string }>
  >({});
  const [playlistOpen, setPlaylistOpen] = useState(false);
  const [playlistInitialExerciseId, setPlaylistInitialExerciseId] = useState<
    string | undefined
  >();
  const [restTimerExerciseKey, setRestTimerExerciseKey] = useState<string | null>(
    null,
  );
  const [workTimerExerciseKey, setWorkTimerExerciseKey] = useState<string | null>(
    null,
  );
  const [workTimerSerieIndex, setWorkTimerSerieIndex] = useState(0);
  const progressFromHook = useRutinaProgreso(
    rutina.id,
    rutina,
    !getDayProgresoProp || !upsertProgresoProp,
  );
  const getDayProgreso = getDayProgresoProp ?? progressFromHook.getDayProgreso;
  const upsertProgreso = upsertProgresoProp ?? progressFromHook.upsertProgreso;
  const { confirmSkip } = useDayCloseConfirm();
  const dayLabel = dayInfo.nombreDia?.trim() || "Este día";
  const dayProgreso = getDayProgreso(
    dayDateKey,
    dayInfo.numeroSemana,
    dayInfo.nombreDia,
  );

  const completedIds = dayProgreso?.ejerciciosCompletados ?? [];
  const { logsByEjercicioId } = useLogsPesos({
    rutinaId: rutina.id,
    semana: dayInfo.numeroSemana,
    dia: dayInfo.nombreDia,
  });
  const { logsByEjercicioId: historicoByEjercicioId } = useHistoricoPesos({
    rutinaId: rutina.id,
    semana: dayInfo.numeroSemana,
    dia: dayInfo.nombreDia,
  });
  const { scheduleSave, getStatus } = useSaveLogPeso();
  const story = rutina.storyPreview;
  const title = story?.title ?? rutina.nombrePlan;
  const subtitle =
    story?.subtitle ?? `${dayInfo.nombreDia} · Semana ${dayInfo.numeroSemana}`;
  const totalExercises = dayInfo.ejercicios.length;
  const playlistTracks = useMemo(
    () => filterEjerciciosConVideo(dayInfo.ejercicios),
    [dayInfo.ejercicios],
  );
  const hasPlaylistVideos = playlistTracks.length > 0;
  const completedIdSet = useMemo(() => new Set(completedIds), [completedIds]);
  const completedCount = dayInfo.ejercicios.filter((ejercicio) =>
    isPlanExerciseDone(ejercicio, completedIdSet, logsByEjercicioId),
  ).length;
  const allExercisesCompleted =
    totalExercises === 0 ||
    dayInfo.ejercicios.every((ejercicio) =>
      isPlanExerciseDone(ejercicio, completedIdSet, logsByEjercicioId),
    );
  const safeStepIndex =
    sequence.length === 0 ? 0 : Math.min(stepIndex, sequence.length - 1);
  const currentStep = sequence[safeStepIndex];
  const nextStep = sequence[safeStepIndex + 1];
  const isLastStep = sequence.length > 0 && safeStepIndex === sequence.length - 1;
  const isIntroView = isIntroStep(currentStep);
  const isRosterView = isRosterStep(currentStep);
  const isOutroView = isOutroStep(currentStep);
  const isExerciseView = currentStep?.kind === "exercise";
  const activeIndex = currentStep?.kind === "exercise" ? currentStep.index : 0;
  const isLastExercise =
    currentStep?.kind === "exercise" && currentStep.index === totalExercises - 1;
  const activeEjercicioBase =
    currentStep?.kind === "exercise"
      ? currentStep.ejercicio
      : dayInfo.ejercicios[activeIndex];
  const activeSlotId = activeEjercicioBase?.id ?? "";
  const activeOverride = activeSlotId ? reemplazoDisplay[activeSlotId] : undefined;
  const activeEjercicio = activeEjercicioBase
    ? activeOverride
      ? { ...activeEjercicioBase, nombre: activeOverride.nombre, videoUrl: activeOverride.videoUrl }
      : activeEjercicioBase
    : undefined;
  const activeExerciseId = activeEjercicio
    ? getExerciseKey(activeEjercicio.id)
    : null;
  const isActiveCompleted = activeEjercicio
    ? isPlanExerciseDone(activeEjercicio, completedIdSet, logsByEjercicioId)
    : false;
  const activeEmbedUrl = activeEjercicio?.videoUrl
    ? getYoutubeEmbedUrl(activeEjercicio.videoUrl)
    : null;
  const selectedVideoExercise = dayInfo.ejercicios.find(
    (ejercicio) => getExerciseKey(ejercicio.id) === selectedVideoKey,
  );
  const selectedVideoEmbedUrl = selectedVideoExercise?.videoUrl
    ? getYoutubeEmbedUrl(selectedVideoExercise.videoUrl)
    : null;
  const selectedVideoWatchUrl = selectedVideoExercise?.videoUrl
    ? getYoutubeWatchUrl(selectedVideoExercise.videoUrl)
    : null;
  const activeEjercicioEnSegundos =
    activeEjercicio && normalizeUnidad(activeEjercicio.unidad) === "segundos";
  const activeSerieSegundos = activeEjercicio
    ? prescriptionForSerie(
        activeEjercicio.series,
        activeEjercicio.repeticiones,
        workTimerSerieIndex,
        activeEjercicio.repeticionesPorSerie,
      )
    : 0;

  useEffect(() => {
    setStepIndex(0);
    setSelectedVideoKey(null);
    setRestTimerExerciseKey(null);
    setWorkTimerExerciseKey(null);
    setWorkTimerSerieIndex(0);
  }, [dayDateKey]);

  async function handleSkipDay() {
    if (!onSkipDay || isDayCompleted) return;
    const confirmed = await confirmSkip(dayLabel);
    if (confirmed) onSkipDay();
  }

  function handleFinishDay() {
    if (isDayCompleted) return;
    onFinishDay();
  }

  async function saveExerciseCompletion(completedIdsNext: string[]) {
    await upsertProgreso({
      rutinaId: rutina.id,
      dateKey: dayDateKey,
      numeroSemana: dayInfo.numeroSemana,
      nombreDia: dayInfo.nombreDia,
      ejerciciosCompletados: completedIdsNext,
      diaCompletado:
        getDayProgreso(dayDateKey, dayInfo.numeroSemana, dayInfo.nombreDia)
          ?.diaCompletado ?? false,
    });
  }

  async function toggleCompleted(ejercicioId: string) {
    const current = [
      ...(getDayProgreso(dayDateKey, dayInfo.numeroSemana, dayInfo.nombreDia)
        ?.ejerciciosCompletados ?? []),
    ];
    const next = current.includes(ejercicioId)
      ? current.filter((id) => id !== ejercicioId)
      : [...current, ejercicioId];

    await saveExerciseCompletion(next);
  }

  async function markCompleted(ejercicioId: string) {
    const current = [
      ...(getDayProgreso(dayDateKey, dayInfo.numeroSemana, dayInfo.nombreDia)
        ?.ejerciciosCompletados ?? []),
    ];
    if (current.includes(ejercicioId)) return;
    await saveExerciseCompletion([...current, ejercicioId]);
  }

  function goToExercise(index: number) {
    const nextIndex = sequence.findIndex(
      (step) => step.kind === "exercise" && step.index === index,
    );
    if (nextIndex < 0) return;
    setStepIndex(nextIndex);
    setRestTimerExerciseKey(null);
    setWorkTimerExerciseKey(null);
    setWorkTimerSerieIndex(0);
  }

  function openPlaylist(exerciseId?: string) {
    setSelectedVideoKey(null);
    setPlaylistInitialExerciseId(exerciseId);
    setPlaylistOpen(true);
  }

  function closePlaylist() {
    setPlaylistOpen(false);
    setPlaylistInitialExerciseId(undefined);
  }

  function goNext() {
    if (isLastStep) return;
    setRestTimerExerciseKey(null);
    setWorkTimerExerciseKey(null);
    setWorkTimerSerieIndex(0);
    setStepIndex((current) => Math.min(current + 1, sequence.length - 1));
  }

  function goPrev() {
    setRestTimerExerciseKey(null);
    setWorkTimerExerciseKey(null);
    setWorkTimerSerieIndex(0);
    setStepIndex((current) => Math.max(current - 1, 0));
  }

  function openWorkTimer() {
    if (!activeExerciseId) return;
    setRestTimerExerciseKey(null);
    setWorkTimerSerieIndex(0);
    setWorkTimerExerciseKey(activeExerciseId);
  }

  const steps = sequence.map((step, index) => {
    const completed =
      step.kind === "exercise"
        ? isPlanExerciseDone(step.ejercicio, completedIdSet, logsByEjercicioId)
        : isOutroStep(step)
          ? isDayCompleted || index < safeStepIndex
          : index < safeStepIndex;

    return {
      id: `${step.kind}-${index}`,
      label: storyStepLabel(step),
      completed,
    };
  });

  const finishDayLabel = isDayCompleted
    ? "Día completado ✓"
    : allExercisesCompleted
      ? "Finalizar día"
      : "Marcar como completado";
  const showFinishHint =
    isLastExercise &&
    !isDayCompleted &&
    !allExercisesCompleted &&
    (isOutroStep(nextStep) || isLastStep);

  return (
    <section className="training-story" aria-label="Preview de rutina">
      <StoryBackground media={story?.background} />
      <div className="training-story__scrim" />

      <div className="training-story__content">
        {steps.length > 1 ? (
          <div
            className="training-story__segments"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={steps.length}
            aria-valuenow={safeStepIndex + 1}
            aria-label={currentStep ? storyStepLabel(currentStep) : "Rutina del día"}
          >
            {steps.map((step, index) => {
              const stateClass = step.completed
                ? " is-completed"
                : index === safeStepIndex
                  ? " is-active"
                  : "";
              return (
                <span
                  key={step.id}
                  className={`training-story__segment${stateClass}`}
                  title={step.label}
                />
              );
            })}
          </div>
        ) : null}

        <div className="training-story__header">
          <span className="training-story__eyebrow">Tu entrenamiento de hoy</span>
          <div className="training-story__headline">
            <h2>{title}</h2>
            <p>{subtitle}</p>
          </div>
        </div>

        {isIntroView && currentStep && "media" in currentStep ? (
          <div className="training-story__step training-story__step--intro">
            <DayIntroMedia
              media={currentStep.media}
              variant="story"
              title={storyStepLabel(currentStep)}
            />
            <p className="training-story__intro-copy">
              {storyStepCopy(currentStep, completedCount, totalExercises)}
            </p>
            <nav className="training-story__nav" aria-label="Navegación de introducción">
              {safeStepIndex > 0 ? (
                <button
                  type="button"
                  className="training-story__nav-btn training-story__nav-btn--ghost"
                  onClick={goPrev}
                >
                  Anterior
                </button>
              ) : (
                <span />
              )}
              <button
                type="button"
                className="training-story__nav-btn training-story__nav-btn--primary"
                onClick={goNext}
              >
                Siguiente
              </button>
            </nav>
          </div>
        ) : null}

        {isRosterView ? (
          <div className="training-story__step training-story__step--roster">
            <p className="training-story__intro-copy">
              Mirá los ejercicios de hoy antes de empezar.
            </p>
            <ol className="training-story__roster">
              {dayInfo.ejercicios.map((ejercicio, index) => (
                <li key={`${ejercicio.id}-${index}`}>
                  <span className="training-story__roster-index">{index + 1}</span>
                  <div className="training-story__roster-copy">
                    <strong>{ejercicio.nombre}</strong>
                    <span>
                      {formatSeriesReps(
                        ejercicio.series,
                        ejercicio.repeticiones,
                        ejercicio.repeticionesPorSerie,
                        "×",
                        ejercicio.unidad,
                      )}
                    </span>
                  </div>
                </li>
              ))}
            </ol>
            <nav className="training-story__nav" aria-label="Navegación del resumen">
              {safeStepIndex > 0 ? (
                <button
                  type="button"
                  className="training-story__nav-btn training-story__nav-btn--ghost"
                  onClick={goPrev}
                >
                  Anterior
                </button>
              ) : (
                <span />
              )}
              <div className="training-story__nav-actions">
                {hasPlaylistVideos ? (
                  <button
                    type="button"
                    className="training-story__nav-btn training-story__nav-btn--ghost"
                    onClick={() => openPlaylist()}
                  >
                    Ver playlist
                  </button>
                ) : null}
                <button
                  type="button"
                  className="training-story__nav-btn training-story__nav-btn--primary"
                  onClick={goNext}
                >
                  Empezar
                </button>
              </div>
            </nav>
          </div>
        ) : null}

        {isOutroView && currentStep && "media" in currentStep ? (
          <div className="training-story__step training-story__step--outro">
            <DayIntroMedia
              media={currentStep.media}
              variant="story"
              title={storyStepLabel(currentStep)}
            />
            <p className="training-story__outro-copy">
              {storyStepCopy(currentStep, completedCount, totalExercises)}
            </p>
            <nav className="training-story__nav" aria-label="Navegación de despedida">
              <button
                type="button"
                className="training-story__nav-btn training-story__nav-btn--ghost"
                onClick={goPrev}
              >
                Anterior
              </button>
              {isLastStep ? (
                <div className="training-story__nav-actions">
                  <button
                    type="button"
                    className={`training-story__nav-btn training-story__nav-btn--primary${
                      isDayCompleted ? " is-completed" : ""
                    }`}
                    disabled={isDayCompleted}
                    onClick={handleFinishDay}
                  >
                    {finishDayLabel}
                  </button>
                  {onSkipDay && !isDayCompleted ? (
                    <button
                      type="button"
                      className="training-story__nav-btn training-story__nav-btn--ghost"
                      onClick={handleSkipDay}
                    >
                      No entrené hoy
                    </button>
                  ) : null}
                </div>
              ) : (
                <button
                  type="button"
                  className="training-story__nav-btn training-story__nav-btn--primary"
                  onClick={goNext}
                >
                  Siguiente
                </button>
              )}
            </nav>
          </div>
        ) : null}

        {isExerciseView && totalExercises > 0 && activeEjercicio && activeExerciseId ? (
          <div className="training-story__step training-story__step--exercise">
            <p className="training-story__counter">
              Ejercicio {activeIndex + 1} de {totalExercises}
            </p>

            {totalExercises > 1 ? (
              <div className="training-story__exercise-switcher" role="list">
                {dayInfo.ejercicios.map((ejercicio, index) => (
                  <button
                    key={`${ejercicio.id}-${index}`}
                    type="button"
                    role="listitem"
                    className={
                      index === activeIndex
                        ? "training-story__exercise-chip is-active"
                        : "training-story__exercise-chip"
                    }
                    onClick={() => goToExercise(index)}
                  >
                    {index + 1}. {ejercicio.nombre}
                  </button>
                ))}
              </div>
            ) : null}

            <div className="training-story__exercise-header">
              <h3 className="training-story__exercise-name">
                {activeEjercicio.nombre}
              </h3>
              <SustitucionEjercicioFlow
                slotEjercicioId={activeSlotId}
                slotEjercicioNombre={activeEjercicioBase?.nombre ?? activeEjercicio.nombre}
                rutinaId={rutina.id}
                dateKey={dayDateKey}
                numeroSemana={dayInfo.numeroSemana}
                nombreDia={dayInfo.nombreDia}
                ejerciciosCompletados={completedIds}
                ejercicioReemplazos={dayProgreso?.ejercicioReemplazos}
                diaCompletado={Boolean(dayProgreso?.diaCompletado)}
                diaOmitido={dayProgreso?.diaOmitido}
                upsertProgreso={upsertProgreso}
                onApplied={(reemplazo) => {
                  setReemplazoDisplay((current) => ({
                    ...current,
                    [activeSlotId]: {
                      nombre: reemplazo.nombre,
                      videoUrl: reemplazo.videoUrl,
                    },
                  }));
                }}
              />
              <span className="training-story__exercise-scheme">
                {formatSeriesReps(
                  activeEjercicio.series,
                  activeEjercicio.repeticiones,
                  activeEjercicio.repeticionesPorSerie,
                  "×",
                  activeEjercicio.unidad,
                )}
              </span>
            </div>

            <div className="training-story__exercise-actions">
              {activeEmbedUrl ? (
                <button
                  className="training-story__action-btn"
                  type="button"
                  aria-label={`Ver video de ${activeEjercicio.nombre}`}
                  onClick={() => setSelectedVideoKey(activeExerciseId)}
                >
                  <VideoPlayIcon size={18} />
                  <span className="training-story__action-label">Video</span>
                </button>
              ) : null}
              {hasPlaylistVideos ? (
                <button
                  className="training-story__action-btn"
                  type="button"
                  aria-label="Ver playlist del día"
                  onClick={() => openPlaylist(activeEjercicio.id)}
                >
                  <VideoPlayIcon size={18} />
                  <span className="training-story__action-label">Playlist</span>
                </button>
              ) : null}
              {activeEjercicioEnSegundos ? (
                <button
                  className="training-story__action-btn"
                  type="button"
                  aria-label={`Cronómetro de ${activeSerieSegundos} segundos`}
                  onClick={openWorkTimer}
                >
                  <RestTimerIcon size={18} />
                  <span className="training-story__action-label">
                    Cronómetro · {activeSerieSegundos}s
                  </span>
                </button>
              ) : null}
              <button
                className="training-story__action-btn"
                type="button"
                aria-label={`Descanso ${formatDescanso(activeEjercicio.descansoSegundos)}`}
                onClick={() => {
                  setWorkTimerExerciseKey(null);
                  setRestTimerExerciseKey(activeExerciseId);
                }}
              >
                <RestTimerIcon size={18} />
                <span className="training-story__action-label">
                  Descanso · {formatDescanso(activeEjercicio.descansoSegundos)}
                </span>
              </button>
            </div>

            {activeEjercicio.registro === "check" ? (
              <button
                type="button"
                className={`training-story__complete-btn${
                  isActiveCompleted ? " is-completed" : ""
                }`}
                aria-pressed={isActiveCompleted}
                onClick={() => void toggleCompleted(activeExerciseId)}
              >
                <span className="training-story__complete-icon" aria-hidden>
                  {isActiveCompleted ? "✓" : ""}
                </span>
                {isActiveCompleted ? "Completado" : "Marcar como completado"}
              </button>
            ) : (
              <section className="training-story__weight-log">
                <h4>Registrá tus pesos</h4>
                <ExerciseWeightLog
                  ejercicio={activeEjercicio}
                  rutinaId={rutina.id}
                  semana={dayInfo.numeroSemana}
                  dia={dayInfo.nombreDia}
                  initialPesos={logsByEjercicioId[activeEjercicio.id]}
                  historicoPesos={historicoByEjercicioId[activeEjercicio.id]}
                  saveStatus={getStatus(activeEjercicio.id)}
                  variant="story"
                  onPesosChange={(payload) => {
                    scheduleSave(payload);
                    void markCompleted(payload.ejercicioId);
                  }}
                />
              </section>
            )}

            <nav
              className="training-story__nav"
              aria-label="Navegación entre ejercicios"
            >
              <button
                type="button"
                className="training-story__nav-btn training-story__nav-btn--ghost"
                disabled={safeStepIndex === 0}
                onClick={goPrev}
              >
                Anterior
              </button>
              {isLastStep ? (
                <div className="training-story__nav-actions">
                  <button
                    type="button"
                    className={`training-story__nav-btn training-story__nav-btn--primary${
                      isDayCompleted ? " is-completed" : ""
                    }`}
                    disabled={isDayCompleted}
                    onClick={handleFinishDay}
                  >
                    {finishDayLabel}
                  </button>
                  {onSkipDay && !isDayCompleted ? (
                    <button
                      type="button"
                      className="training-story__nav-btn training-story__nav-btn--ghost"
                      onClick={handleSkipDay}
                    >
                      No entrené hoy
                    </button>
                  ) : null}
                </div>
              ) : (
                <button
                  type="button"
                  className="training-story__nav-btn training-story__nav-btn--primary"
                  onClick={goNext}
                >
                  Siguiente
                </button>
              )}
            </nav>
            {showFinishHint ? (
              <p className="training-story__finish-hint">
                {onSkipDay
                  ? "Podés marcar el día como completado aunque te falten ejercicios, o indicar que no entrenaste hoy."
                  : "Podés marcar el día como completado aunque te falten ejercicios."}
              </p>
            ) : null}
          </div>
        ) : null}

        {isExerciseView && totalExercises === 0 ? (
          <p className="training-story__empty">
            Este día no tiene ejercicios cargados.
          </p>
        ) : null}

        {sequence.length === 0 ? (
          <p className="training-story__empty">
            Este día no tiene ejercicios cargados.
          </p>
        ) : null}
      </div>

      {selectedVideoExercise && selectedVideoEmbedUrl && typeof document !== "undefined"
        ? createPortal(
            <div className="routine-video" role="dialog" aria-modal="true">
              <button
                className="routine-video__backdrop"
                type="button"
                aria-label="Cerrar video"
                onClick={() => setSelectedVideoKey(null)}
              />
              <article className="routine-video__panel">
                <div className="routine-video__header">
                  <div>
                    <span>Video del ejercicio</span>
                    <h3>{selectedVideoExercise.nombre}</h3>
                    {selectedVideoWatchUrl ? (
                      <a
                        className="routine-video__external"
                        href={selectedVideoWatchUrl}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Abrir en YouTube
                      </a>
                    ) : null}
                  </div>
                  <button type="button" onClick={() => setSelectedVideoKey(null)}>
                    Cerrar
                  </button>
                </div>
                <div className="routine-video__frame">
                  <YoutubePlayer
                    videoUrl={selectedVideoExercise.videoUrl}
                    title={selectedVideoExercise.nombre}
                    fill
                    showOpenLink={false}
                  />
                </div>
              </article>
            </div>,
            document.body,
          )
        : null}

      {workTimerExerciseKey === activeExerciseId && activeEjercicio ? (
        <RestTimerModal
          variant="work"
          ejercicioNombre={activeEjercicio.nombre}
          descansoSegundos={activeSerieSegundos}
          contextLabel={`Serie ${workTimerSerieIndex + 1} de ${activeEjercicio.series}`}
          hasNextSerie={workTimerSerieIndex < activeEjercicio.series - 1}
          onNextSerie={() =>
            setWorkTimerSerieIndex((current) => current + 1)
          }
          onClose={() => {
            setWorkTimerExerciseKey(null);
            setWorkTimerSerieIndex(0);
          }}
        />
      ) : null}

      {restTimerExerciseKey === activeExerciseId && activeEjercicio ? (
        <RestTimerModal
          ejercicioNombre={activeEjercicio.nombre}
          descansoSegundos={activeEjercicio.descansoSegundos}
          onClose={() => setRestTimerExerciseKey(null)}
        />
      ) : null}

      {playlistOpen ? (
        <ExerciseDayPlaylistModal
          ejercicios={dayInfo.ejercicios}
          initialExerciseId={playlistInitialExerciseId}
          onClose={closePlaylist}
        />
      ) : null}
    </section>
  );
}
