import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

type Tone = "blue" | "red" | "ok" | "warn" | "sky" | "neutral";
const TONES: Record<Tone, string> = {
  blue: "bg-blue-soft text-blue-text",
  red: "bg-red-soft text-red-text",
  ok: "bg-ok-soft text-ok",
  warn: "bg-warn-soft text-warn",
  sky: "bg-sky-soft text-sky-text",
  neutral: "bg-tile text-ink-2 border border-tileline",
};

export function Pill({ tone = "blue", className, ...rest }: HTMLAttributes<HTMLSpanElement> & { tone?: Tone }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-[11px] py-[5px] text-[12.5px] font-bold whitespace-nowrap",
        TONES[tone],
        className,
      )}
      {...rest}
    />
  );
}
