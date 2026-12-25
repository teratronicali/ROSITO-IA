"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

const FOCUSABLE =
  'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

type Props = {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  /** Ancho máximo en tablet/escritorio. */
  maxWidth?: string;
  className?: string;
};

/**
 * Diálogo accesible: centrado en tablet/escritorio, hoja inferior en celular.
 * Atrapa el foco, cierra con Esc o tocando el fondo y devuelve el foco al cerrar.
 */
export function Modal({ open, onClose, title, description, children, maxWidth = "max-w-[450px]", className }: Props) {
  const titleId = useId();
  const descId = useId();
  const panel = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const el = panel.current;
    const first = el?.querySelector<HTMLElement>("[data-autofocus]") ?? el?.querySelector<HTMLElement>(FOCUSABLE);
    (first ?? el)?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onCloseRef.current();
        return;
      }
      if (e.key !== "Tab" || !el) return;
      const items = Array.from(el.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((n) => n.offsetParent !== null);
      if (items.length === 0) {
        e.preventDefault();
        return;
      }
      const a = items[0] as HTMLElement;
      const z = items[items.length - 1] as HTMLElement;
      if (e.shiftKey && document.activeElement === a) {
        e.preventDefault();
        z.focus();
      } else if (!e.shiftKey && document.activeElement === z) {
        e.preventDefault();
        a.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      previous?.focus?.();
    };
  }, [open]);

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[60] flex items-end justify-center bg-[var(--scrim)] backdrop-blur-[7px] md:items-center md:p-6"
    >
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descId : undefined}
        tabIndex={-1}
        className={cn(
          "anim-sheet relative max-h-[92dvh] w-full overflow-y-auto rounded-t-[30px] border border-line bg-solid px-[18px] pt-6 pb-[calc(env(safe-area-inset-bottom)+26px)] shadow-[var(--shadow-up)] outline-none md:rounded-[30px] md:p-[26px]",
          maxWidth,
          className,
        )}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar"
          className="press absolute top-3.5 right-3.5 inline-flex size-12 items-center justify-center rounded-full border-0 bg-transparent text-ink-3"
        >
          <X size={20} aria-hidden="true" />
        </button>
        <h2 id={titleId} className="title mb-1 pr-10 text-[21px] leading-tight tracking-[-.02em]">
          {title}
        </h2>
        {description ? (
          <p id={descId} className="mb-4 text-sm text-ink-2">
            {description}
          </p>
        ) : (
          <div className="mb-4" />
        )}
        {children}
      </div>
    </div>,
    document.body,
  );
}

/** Alias semántico: en celular siempre es una hoja inferior. */
export const Sheet = Modal;
