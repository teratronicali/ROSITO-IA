"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Info, X } from "lucide-react";
import { NAV } from "@/components/layout/nav";

const KEY = "rosito-aviso-ejemplo-descartado";
const LINKS = ["finanzas", "mercado", "perras", "aseo", "nina", "entrenos", "calendario"] as const;

/** Aviso descartable: la base trae datos de ejemplo que hay que cambiar por los reales. */
export function AvisoEjemplo() {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    try {
      setVisible(localStorage.getItem(KEY) !== "1");
    } catch {
      setVisible(true);
    }
  }, []);
  if (!visible) return null;
  const dismiss = () => {
    setVisible(false);
    try {
      localStorage.setItem(KEY, "1");
    } catch {
      /* sin almacenamiento: solo se oculta ahora */
    }
  };
  return (
    <section aria-label="Aviso sobre los datos de ejemplo" className="glass-card relative border-[rgba(245,158,11,.4)] p-4 pr-14 md:p-5 md:pr-16">
      <div className="flex items-start gap-3">
        <span className="mt-0.5 inline-flex size-10 shrink-0 items-center justify-center rounded-[14px] bg-warn-soft text-warn">
          <Info size={20} aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <p className="text-[14.5px] font-bold text-ink">Los montos y fechas iniciales son de ejemplo; cámbialos por los reales.</p>
          <p className="mt-0.5 text-[13px] text-ink-2">Revisa cada módulo y corrige lo que no corresponda. No se borró ni se cambió nada por ti.</p>
          <ul className="mt-2.5 flex flex-wrap gap-2">
            {LINKS.map((k) => {
              const n = NAV[k]!;
              return (
                <li key={k}>
                  <Link href={n.href} className="press inline-flex min-h-11 items-center gap-1.5 rounded-full border border-line bg-solid px-3.5 text-[13px] font-bold text-ink no-underline">
                    <n.icon size={15} aria-hidden="true" /> {n.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
      <button
        type="button"
        onClick={dismiss}
        aria-label="Descartar aviso"
        className="press absolute top-2 right-2 inline-flex size-12 items-center justify-center rounded-full border-0 bg-transparent text-ink-3"
      >
        <X size={20} aria-hidden="true" />
      </button>
    </section>
  );
}
