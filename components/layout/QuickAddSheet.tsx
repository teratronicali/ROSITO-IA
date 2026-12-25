"use client";

import { Baby, BrushCleaning, CalendarDays, PawPrint, Receipt, ShoppingCart, type LucideIcon } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { IconBubble } from "@/components/ui/Card";
import { useQuickAdd, type QuickKind } from "@/components/providers/QuickAddProvider";

const ACTIONS: { kind: QuickKind; label: string; icon: LucideIcon; tone: "blue" | "red" | "sky" | "ok" }[] = [
  { kind: "gasto", label: "Registrar gasto", icon: Receipt, tone: "blue" },
  { kind: "mercado", label: "Agregar al mercado", icon: ShoppingCart, tone: "red" },
  { kind: "aseo", label: "Marcar aseo", icon: BrushCleaning, tone: "sky" },
  { kind: "cita", label: "Nueva cita", icon: CalendarDays, tone: "ok" },
  { kind: "panal", label: "Usar pañal", icon: Baby, tone: "sky" },
  { kind: "comida", label: "Dar comida", icon: PawPrint, tone: "red" },
];

export function QuickAddSheet() {
  const { open, closeQuick, run } = useQuickAdd();
  return (
    <Modal open={open} onClose={closeQuick} title="¿Qué hacemos?">
      <div className="grid grid-cols-2 gap-[11px]">
        {ACTIONS.map(({ kind, label, icon: Icon, tone }) => (
          <button
            key={kind}
            type="button"
            onClick={() => run(kind)}
            className="press tile flex min-h-[104px] flex-col justify-between p-4 text-left text-[14.5px] font-bold text-ink"
          >
            <IconBubble tone={tone} size={44}>
              <Icon size={22} aria-hidden="true" />
            </IconBubble>
            {label}
          </button>
        ))}
      </div>
    </Modal>
  );
}
