"use client";

import { forwardRef, type InputHTMLAttributes } from "react";
import { Input } from "@/components/ui/Field";
import { parseCOP } from "@/lib/schemas";

const nf = new Intl.NumberFormat("es-CO", { maximumFractionDigits: 0 });

/** "1250000" → "1.250.000" (vacío si no hay dígitos). */
export function groupDigits(text: string): string {
  const n = parseCOP(text);
  return n > 0 || /\d/.test(text) ? nf.format(n) : "";
}

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "onChange" | "type"> & {
  value: string;
  onValueChange: (formatted: string) => void;
  invalid?: boolean;
};

/** Campo de pesos: separa los miles con puntos mientras se escribe ("1.250.000"). */
export const MoneyInput = forwardRef<HTMLInputElement, Props>(function MoneyInput({ value, onValueChange, ...rest }, ref) {
  return (
    <Input
      ref={ref}
      inputMode="numeric"
      autoComplete="off"
      value={value}
      onChange={(e) => onValueChange(groupDigits(e.target.value))}
      {...rest}
    />
  );
});
