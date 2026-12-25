import { NAV } from "@/components/layout/nav";
import { PageHeader } from "@/components/layout/PageHeader";
import { EmptyState } from "@/components/ui/EmptyState";

/** Encabezado + estado vacío; cada pasada siguiente reemplaza esto por el módulo real. */
export function ModulePlaceholder({ id }: { id: keyof typeof NAV }) {
  const item = NAV[id]!;
  const Icon = item.icon;
  return (
    <>
      <PageHeader title={item.title} subtitle={item.subtitle} />
      <EmptyState
        icon={<Icon size={30} aria-hidden="true" />}
        title="Esta sección está en construcción"
        description="Pronto vas a poder usarla desde aquí."
      />
    </>
  );
}
