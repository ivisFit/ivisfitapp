"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ProfeChromeTabs } from "@/features/profe/components/ProfeChromeTabs";
import { BancoEjercicios } from "@/features/profe/pages/BancoEjercicios";
import { GestionAlimentos } from "@/features/profe/pages/GestionAlimentos";
import { GestionTutoriales } from "@/features/profe/pages/GestionTutoriales";
import { GestionPlaylists } from "@/features/profe/pages/GestionPlaylists";
import { GestionVideosSemana } from "@/features/profe/pages/GestionVideosSemana";
import {
  profeCatalogoAlimentosRoute,
  getCatalogoPlaylistIdFromPath,
  profeCatalogoPlaylistsRoute,
  profeCatalogoTutorialesRoute,
  profeCatalogoVideosSemanaRoute,
  profeRoutes,
} from "@/routes/paths";

type CatalogoTab = "ejercicios" | "alimentos" | "tutoriales" | "playlists" | "videos-semana";

function getTabFromSearchParams(
  searchParams: ReturnType<typeof useSearchParams>,
): CatalogoTab {
  const tab = searchParams.get("tab");
  if (tab === "alimentos") return "alimentos";
  if (tab === "tutoriales") return "tutoriales";
  if (tab === "playlists") return "playlists";
  if (tab === "videos-semana") return "videos-semana";
  return "ejercicios";
}

export function CatalogoView({ playlistId: playlistIdProp }: { playlistId?: string } = {}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const playlistIdFromPath = getCatalogoPlaylistIdFromPath(pathname ?? "");
  const playlistId = playlistIdProp ?? playlistIdFromPath ?? undefined;
  const tab = playlistId ? "playlists" : getTabFromSearchParams(searchParams);
  const ejerciciosRefetchRef = useRef<() => void>(() => {});
  const alimentosRefetchRef = useRef<() => void>(() => {});
  const tutorialesRefetchRef = useRef<() => void>(() => {});
  const [ejerciciosCount, setEjerciciosCount] = useState<number | undefined>();
  const [alimentosCount, setAlimentosCount] = useState<number | undefined>();
  const [tutorialesCount, setTutorialesCount] = useState<number | undefined>();
  const [ejerciciosCountLoading, setEjerciciosCountLoading] = useState(true);
  const [alimentosCountLoading, setAlimentosCountLoading] = useState(true);
  const [tutorialesCountLoading, setTutorialesCountLoading] = useState(true);

  useEffect(() => {
    if (searchParams.get("tab") === "agenda") {
      router.replace(profeRoutes.agenda);
    }
  }, [router, searchParams]);

  function setTab(next: CatalogoTab) {
    if (next === tab) return;

    const href =
      next === "alimentos"
        ? profeCatalogoAlimentosRoute()
        : next === "tutoriales"
          ? profeCatalogoTutorialesRoute()
          : next === "playlists"
            ? profeCatalogoPlaylistsRoute()
            : next === "videos-semana"
              ? profeCatalogoVideosSemanaRoute()
              : profeRoutes.catalogo;

    router.replace(href);
  }

  const ejerciciosLabel =
    ejerciciosCount === 1 ? "EJERCICIO" : "EJERCICIOS";
  const alimentosLabel = alimentosCount === 1 ? "ALIMENTO" : "ALIMENTOS";
  const tutorialesLabel = tutorialesCount === 1 ? "TUTORIAL" : "TUTORIALES";

  return (
    <div className="page catalogo-page">
      <div className="profe-tabbed-content">
        <ProfeChromeTabs
          ariaLabel="Vista de catálogo"
          tabIdPrefix="catalogo-tab"
          activeTab={tab}
          onTabChange={(next) => setTab(next as CatalogoTab)}
          tabs={[
            {
              id: "ejercicios",
              label: ejerciciosLabel,
              shortLabel: "Ejer.",
              count: ejerciciosCount,
              countLoading: ejerciciosCountLoading,
              controls: "catalogo-panel-ejercicios",
            },
            {
              id: "alimentos",
              label: alimentosLabel,
              shortLabel: "Alim.",
              count: alimentosCount,
              countLoading: alimentosCountLoading,
              controls: "catalogo-panel-alimentos",
            },
            {
              id: "tutoriales",
              label: tutorialesLabel,
              shortLabel: "Tutor.",
              count: tutorialesCount,
              countLoading: tutorialesCountLoading,
              controls: "catalogo-panel-tutoriales",
            },
            {
              id: "playlists",
              label: "PLAYLISTS",
              shortLabel: "Playl.",
              controls: "catalogo-panel-playlists",
            },
            {
              id: "videos-semana",
              label: "VIDEOS SEMANA",
              shortLabel: "Semana",
              controls: "catalogo-panel-videos-semana",
            },
          ]}
        />

        {tab === "ejercicios" ? (
          <div
            id="catalogo-panel-ejercicios"
            className="profe-tabbed-content__panel profe-embedded-page"
            role="tabpanel"
            aria-labelledby="catalogo-tab-ejercicios"
          >
            <BancoEjercicios
              embedded
              onRefetchReady={(refetch) => {
                ejerciciosRefetchRef.current = refetch;
              }}
              onCountChange={(count) => {
                setEjerciciosCount(count);
                setEjerciciosCountLoading(false);
              }}
            />
          </div>
        ) : null}

        {tab === "alimentos" ? (
          <div
            id="catalogo-panel-alimentos"
            className="profe-tabbed-content__panel profe-embedded-page"
            role="tabpanel"
            aria-labelledby="catalogo-tab-alimentos"
          >
            <GestionAlimentos
              embedded
              onRefetchReady={(refetch) => {
                alimentosRefetchRef.current = refetch;
              }}
              onCountChange={(count) => {
                setAlimentosCount(count);
                setAlimentosCountLoading(false);
              }}
            />
          </div>
        ) : null}

        {tab === "tutoriales" ? (
          <div
            id="catalogo-panel-tutoriales"
            className="profe-tabbed-content__panel profe-embedded-page"
            role="tabpanel"
            aria-labelledby="catalogo-tab-tutoriales"
          >
            <GestionTutoriales
              embedded
              onRefetchReady={(refetch) => {
                tutorialesRefetchRef.current = refetch;
              }}
              onCountChange={(count) => {
                setTutorialesCount(count);
                setTutorialesCountLoading(false);
              }}
            />
          </div>
        ) : null}

        {tab === "playlists" ? (
          <div
            id="catalogo-panel-playlists"
            className="profe-tabbed-content__panel profe-embedded-page"
            role="tabpanel"
            aria-labelledby="catalogo-tab-playlists"
          >
            <GestionPlaylists embedded playlistId={playlistId ?? null} />
          </div>
        ) : null}

        {tab === "videos-semana" ? (
          <div
            id="catalogo-panel-videos-semana"
            className="profe-tabbed-content__panel profe-embedded-page"
            role="tabpanel"
            aria-labelledby="catalogo-tab-videos-semana"
          >
            <GestionVideosSemana embedded />
          </div>
        ) : null}
      </div>
    </div>
  );
}
