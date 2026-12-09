import { Suspense } from "react";
import { CatalogoView } from "@/features/profe/components/CatalogoView";
import { IvisContentLoader } from "@/components/IvisContentLoader";

function CatalogoFallback() {
  return <IvisContentLoader label="Cargando catálogo" />;
}

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return (
    <Suspense fallback={<CatalogoFallback />}>
      <CatalogoView playlistId={id} />
    </Suspense>
  );
}