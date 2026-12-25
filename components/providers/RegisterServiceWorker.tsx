"use client";

import { useEffect } from "react";

/** Registra el service worker mínimo (solo producción). No cachea datos ni páginas. */
export function RegisterServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {
      /* la app funciona igual sin service worker */
    });
  }, []);
  return null;
}
