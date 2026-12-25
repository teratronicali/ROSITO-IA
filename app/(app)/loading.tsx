import { Skeleton } from "@/components/ui/Skeleton";

export default function Loading() {
  return (
    <div role="status" aria-label="Cargando" className="grid gap-4">
      <Skeleton className="h-9 w-56" />
      <Skeleton className="h-48 w-full rounded-[26px]" />
      <div className="grid gap-4 md:grid-cols-2">
        <Skeleton className="h-40 rounded-[26px]" />
        <Skeleton className="h-40 rounded-[26px]" />
      </div>
    </div>
  );
}
