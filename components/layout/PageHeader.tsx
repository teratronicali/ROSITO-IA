import type { ReactNode } from "react";

/** Título de vista (30 px tablet / 25 px celular) con subtítulo y acciones. */
export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <div className="mx-1 mb-4 flex flex-wrap items-end justify-between gap-3 md:mb-5">
      <div className="min-w-0">
        <h1 className="title text-[25px] leading-[1.15] md:text-[30px]">{title}</h1>
        {subtitle ? <p className="mt-1.5 text-sm text-ink-2">{subtitle}</p> : null}
      </div>
      {actions}
    </div>
  );
}
