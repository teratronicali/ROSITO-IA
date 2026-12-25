import { Skeleton } from "@/components/ui/Skeleton";

/** Estado de carga de una pantalla (mientras llegan los primeros datos). */
export function ScreenSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div role="status" aria-label="Cargando" className="grid gap-4">
      <Skeleton className="h-44 w-full rounded-[26px]" />
      <div className="grid gap-4 md:grid-cols-2">
        {Array.from({ length: rows }, (_, i) => (
          <Skeleton key={i} className="h-40 rounded-[26px]" />
        ))}
      </div>
    </div>
  );
}
