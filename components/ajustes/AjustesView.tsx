"use client";

import { useRouter } from "next/navigation";
import { PageHeader } from "@/components/layout/PageHeader";
import { ErrorState } from "@/components/ui/ErrorState";
import { ScreenSkeleton } from "@/components/ui/ScreenSkeleton";
import { AvisoEjemplo } from "@/components/ajustes/AvisoEjemplo";
import { FamiliaCard } from "@/components/ajustes/FamiliaCard";
import { PerrasCard } from "@/components/ajustes/PerrasCard";
import { SueldosCard } from "@/components/ajustes/SueldosCard";
import { useActiveMember } from "@/components/providers/ActiveMemberProvider";
import { useLiveData } from "@/lib/hooks/useLiveData";
import { useNow } from "@/lib/hooks/useNow";
import { AJUSTES_TABLES, fetchAjustes, type AjustesData } from "@/lib/data/ajustes";

export function AjustesView({ initial, initialError, nowIso }: { initial: AjustesData | null; initialError: string | null; nowIso: string }) {
  useNow(nowIso);
  const router = useRouter();
  const { sessionMemberId } = useActiveMember();
  const { data, error, loading, reload, sb } = useLiveData(initial, fetchAjustes, AJUSTES_TABLES, initialError);

  /** Recarga esta pantalla y también el layout (el selector de avatares y los nombres salen de allí). */
  const changed = () => {
    void reload();
    router.refresh();
  };

  const header = <PageHeader title="Ajustes" subtitle="Familia, mascotas e ingresos" />;
  if (!data) {
    return (
      <>
        {header}
        {loading && !error ? <ScreenSkeleton rows={2} /> : <ErrorState message={error ?? "Inténtalo de nuevo."} onRetry={() => void reload()} />}
      </>
    );
  }

  const isAdmin = data.members.find((m) => m.id === sessionMemberId)?.role === "admin";

  return (
    <>
      {header}
      <div className="grid gap-4 md:gap-[18px]">
        <AvisoEjemplo />
        <div className="grid items-start gap-4 md:gap-[18px] xl:grid-cols-2">
          <FamiliaCard sb={sb} members={data.members} isAdmin={isAdmin} sessionMemberId={sessionMemberId} onChanged={changed} />
          <div className="grid gap-4 md:gap-[18px]">
            <PerrasCard sb={sb} pets={data.pets} onChanged={changed} />
            <SueldosCard />
          </div>
        </div>
      </div>
    </>
  );
}
