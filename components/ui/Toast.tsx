"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AlertCircle, CheckCircle2, Undo2 } from "lucide-react";
import { cn } from "@/lib/utils";

export type ToastActor = { name: string; ring: string; src: string | null };

export type ToastOptions = {
  message: string;
  /** Si se pasa, aparece el botón «Deshacer (5s)». */
  undo?: () => void | Promise<void>;
  tone?: "default" | "error" | "success";
  actor?: ToastActor | null;
};

type ToastItem = ToastOptions & { key: number };

const DURATION = 5;
const ToastContext = createContext<{ showToast: (t: ToastOptions) => void } | null>(null);

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast debe usarse dentro de <ToastProvider>");
  return ctx;
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<ToastItem | null>(null);
  const counter = useRef(0);

  const showToast = useCallback((t: ToastOptions) => {
    counter.current += 1;
    setToast({ ...t, key: counter.current });
  }, []);

  const value = useMemo(() => ({ showToast }), [showToast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      {toast ? <ToastView key={toast.key} toast={toast} onClose={() => setToast(null)} /> : null}
    </ToastContext.Provider>
  );
}

function ToastView({ toast, onClose }: { toast: ToastItem; onClose: () => void }) {
  const [left, setLeft] = useState(DURATION);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const hasUndo = Boolean(toast.undo);
  const duration = toast.tone === "error" ? 7 : DURATION;

  useEffect(() => {
    setLeft(duration);
    const tick = setInterval(() => setLeft((s) => Math.max(0, s - 1)), 1000);
    const end = setTimeout(() => closeRef.current(), duration * 1000);
    return () => {
      clearInterval(tick);
      clearTimeout(end);
    };
  }, [duration]);

  const Icon = toast.tone === "error" ? AlertCircle : toast.tone === "success" ? CheckCircle2 : null;

  return (
    <div
      className="pointer-events-none fixed inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+88px)] z-[70] flex justify-center md:bottom-6"
      aria-live={toast.tone === "error" ? "assertive" : "polite"}
    >
      <div
        role={toast.tone === "error" ? "alert" : "status"}
        className="anim-in pointer-events-auto max-w-full overflow-hidden rounded-[20px] border border-white/15 bg-[#0F172A] text-white shadow-[0_24px_50px_-14px_rgba(0,0,0,.6)]"
      >
        <div className="flex min-h-14 items-center gap-3 py-2 pr-2 pl-3.5">
          {toast.actor ? (
            <span
              className="inline-block size-8 shrink-0 overflow-hidden rounded-full p-[2px]"
              style={{ background: toast.actor.ring }}
              aria-hidden="true"
            >
              {toast.actor.src ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={toast.actor.src} alt="" width={28} height={28} className="size-full rounded-full object-cover" />
              ) : (
                <span className="flex size-full items-center justify-center rounded-full bg-white/20 text-[11px] font-bold">
                  {toast.actor.name.charAt(0)}
                </span>
              )}
            </span>
          ) : Icon ? (
            <Icon size={20} className={toast.tone === "error" ? "text-[#FF9099]" : "text-[#5BE08D]"} aria-hidden="true" />
          ) : null}
          <span className="text-sm leading-snug font-semibold">{toast.message}</span>
          {hasUndo ? (
            <button
              type="button"
              onClick={() => {
                const undo = toast.undo;
                onClose();
                void undo?.();
              }}
              className={cn(
                "press inline-flex min-h-12 shrink-0 items-center gap-1.5 rounded-[13px] border-0 bg-white/15 px-3.5 text-[13px] font-bold whitespace-nowrap text-white",
              )}
            >
              <Undo2 size={15} aria-hidden="true" />
              Deshacer ({left}s)
            </button>
          ) : (
            <span className="w-1.5" />
          )}
        </div>
        <div className="h-[3px] bg-brand-red" style={{ animation: `rzBar ${duration}s linear forwards` }} />
      </div>
    </div>
  );
}
