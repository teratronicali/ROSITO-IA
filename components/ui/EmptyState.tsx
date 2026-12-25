import type { ReactNode } from "react";
import { IconBubble } from "@/components/ui/Card";
import { cn } from "@/lib/utils";

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("glass-card flex flex-col items-center px-6 py-12 text-center", className)}>
      <IconBubble size={64}>{icon}</IconBubble>
      <h2 className="title mt-4 text-xl tracking-[-.02em]">{title}</h2>
      {description ? <p className="mt-1.5 max-w-[46ch] text-sm text-ink-2">{description}</p> : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}
