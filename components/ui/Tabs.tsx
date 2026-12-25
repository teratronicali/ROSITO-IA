"use client";

import { useRef, type KeyboardEvent, type ReactNode } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";

export type SegOption<K extends string> = { value: K; label: ReactNode; disabled?: boolean };

const WRAP = "inline-flex max-w-full gap-0.5 overflow-x-auto rounded-full bg-track p-1 noscroll";
const itemCls = (on: boolean) =>
  cn(
    "press inline-flex min-h-12 items-center gap-[7px] rounded-full border-0 px-4 text-[13.5px] font-bold whitespace-nowrap",
    on ? "bg-solid text-ink shadow-[0_2px_8px_-2px_rgba(15,23,42,.24)]" : "bg-transparent text-ink-2",
  );

/** Selector segmentado (botones con aria-pressed). */
export function Segmented<K extends string>({
  value,
  options,
  onChange,
  label,
  className,
}: {
  value: K;
  options: SegOption<K>[];
  onChange: (v: K) => void;
  label?: string;
  className?: string;
}) {
  return (
    <div role="group" aria-label={label} className={cn(WRAP, className)}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          disabled={o.disabled}
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
          className={itemCls(value === o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Pestañas accesibles (tablist con flechas del teclado). El contenido lo pinta quien lo usa. */
export function Tabs<K extends string>({
  value,
  options,
  onChange,
  label,
  idPrefix = "tab",
  className,
}: {
  value: K;
  options: SegOption<K>[];
  onChange: (v: K) => void;
  label: string;
  idPrefix?: string;
  className?: string;
}) {
  const refs = useRef(new Map<K, HTMLButtonElement>());

  const onKey = (e: KeyboardEvent) => {
    const enabled = options.filter((o) => !o.disabled);
    const i = enabled.findIndex((o) => o.value === value);
    let next: SegOption<K> | undefined;
    if (e.key === "ArrowRight") next = enabled[(i + 1) % enabled.length];
    else if (e.key === "ArrowLeft") next = enabled[(i - 1 + enabled.length) % enabled.length];
    else if (e.key === "Home") next = enabled[0];
    else if (e.key === "End") next = enabled[enabled.length - 1];
    if (next) {
      e.preventDefault();
      onChange(next.value);
      refs.current.get(next.value)?.focus();
    }
  };

  return (
    <div role="tablist" aria-label={label} onKeyDown={onKey} className={cn(WRAP, className)}>
      {options.map((o) => (
        <button
          key={o.value}
          ref={(el) => {
            if (el) refs.current.set(o.value, el);
            else refs.current.delete(o.value);
          }}
          type="button"
          role="tab"
          id={`${idPrefix}-${o.value}`}
          aria-selected={value === o.value}
          aria-controls={`${idPrefix}-panel-${o.value}`}
          tabIndex={value === o.value ? 0 : -1}
          disabled={o.disabled}
          onClick={() => onChange(o.value)}
          className={itemCls(value === o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Segmentado de navegación (enlaces). */
export function SegmentedLinks({
  items,
  activeHref,
  className,
}: {
  items: { href: string; label: ReactNode }[];
  activeHref: string;
  className?: string;
}) {
  return (
    <nav className={cn(WRAP, className)}>
      {items.map((it) => (
        <Link
          key={it.href}
          href={it.href}
          aria-current={activeHref === it.href ? "page" : undefined}
          className={cn(itemCls(activeHref === it.href), "no-underline")}
        >
          {it.label}
        </Link>
      ))}
    </nav>
  );
}
