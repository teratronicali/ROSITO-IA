"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Options = {
  /** Espera tras el último cambio antes de refrescar (ms). */
  debounceMs?: number;
  /** Por defecto: router.refresh(). */
  onChange?: () => void;
  enabled?: boolean;
};

/**
 * Se suscribe a cambios de tablas públicas (Supabase Realtime) y refresca la vista
 * con debounce. Limpia canal y temporizador al desmontar.
 */
export function useRealtimeRefresh(tables: string[], { debounceMs = 400, onChange, enabled = true }: Options = {}) {
  const router = useRouter();
  const handler = useRef<() => void>(() => router.refresh());
  handler.current = onChange ?? (() => router.refresh());
  const key = tables.join(",");

  useEffect(() => {
    if (!enabled || !key) return;
    const supabase = createClient();
    let timer: ReturnType<typeof setTimeout> | null = null;
    const fire = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => handler.current(), debounceMs);
    };

    let channel = supabase.channel(`rt:${key}:${Math.random().toString(36).slice(2, 8)}`);
    for (const table of key.split(",")) {
      channel = channel.on("postgres_changes", { event: "*", schema: "public", table }, fire);
    }
    channel.subscribe();

    return () => {
      if (timer) clearTimeout(timer);
      void supabase.removeChannel(channel);
    };
  }, [key, debounceMs, enabled]);
}
