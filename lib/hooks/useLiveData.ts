"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRealtimeRefresh } from "@/lib/realtime";
import { useSupabase } from "@/lib/hooks/useSupabase";
import { today } from "@/lib/dates";
import { dataErrorMessage } from "@/lib/errors";
import type { Sb } from "@/lib/supabase/types";

type Updater<T> = T | ((prev: T) => T);

/**
 * Datos de una pantalla: arrancan con lo que trajo el servidor, se actualizan al instante
 * con cambios optimistas (`setData`) y se vuelven a pedir cuando otro dispositivo cambia
 * algo (Realtime), al volver a la pestaña, al recuperar internet o al cambiar el día.
 */
export function useLiveData<T>(
  initial: T | null,
  fetcher: (sb: Sb) => Promise<T>,
  tables: string[],
  initialError: string | null = null,
) {
  const sb = useSupabase();
  const [data, setDataState] = useState<T | null>(initial);
  const [error, setError] = useState<string | null>(initialError);
  const [loading, setLoading] = useState(initial === null && initialError === null);
  const seq = useRef(0);
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;
  const dataRef = useRef<T | null>(initial);
  dataRef.current = data;

  const reload = useCallback(async (): Promise<T | null> => {
    const id = ++seq.current;
    try {
      const next = await fetcherRef.current(sb);
      if (id === seq.current) {
        setDataState(next);
        setError(null);
      }
      return next;
    } catch (e) {
      if (id === seq.current) setError(e instanceof Error ? e.message : dataErrorMessage(null));
      return null;
    } finally {
      if (id === seq.current) setLoading(false);
    }
  }, [sb]);

  /** Cambio optimista: invalida cualquier consulta en vuelo para que no lo pise con datos viejos. */
  const setData = useCallback((updater: Updater<T>) => {
    seq.current++;
    setDataState((prev) => {
      if (prev === null) return prev;
      return typeof updater === "function" ? (updater as (p: T) => T)(prev) : updater;
    });
  }, []);

  useEffect(() => {
    if (initial === null) void reload();
    // solo al montar
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useRealtimeRefresh(tables, { debounceMs: 250, onChange: () => void reload() });

  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === "visible") void reload();
    };
    const onOnline = () => void reload();
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("online", onOnline);
    let day = today();
    const timer = setInterval(() => {
      const now = today();
      if (now !== day) {
        day = now;
        void reload();
      }
    }, 30_000);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("online", onOnline);
      clearInterval(timer);
    };
  }, [reload]);

  return { data, setData, error, loading, reload, sb };
}
