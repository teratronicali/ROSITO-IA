"use client";

import { useCallback, useMemo } from "react";
import { useActiveMember } from "@/components/providers/ActiveMemberProvider";
import { useToast } from "@/components/ui/Toast";
import { dataErrorMessage } from "@/lib/errors";

type ErrLike = { message?: string; code?: string } | string | null | undefined;

/** Toasts de las acciones rápidas: éxito con avatar de quien actuó (+ Deshacer) y error visible. */
export function useFeedback() {
  const { notify, active } = useActiveMember();
  const { showToast } = useToast();

  const fail = useCallback(
    (error: ErrLike) => {
      showToast({ message: typeof error === "string" ? error : dataErrorMessage(error), tone: "error" });
    },
    [showToast],
  );

  const ok = useCallback(
    (message: string, undo?: () => void | Promise<void>) => {
      notify({
        message,
        undo: undo
          ? async () => {
              try {
                await undo();
              } catch (e) {
                fail(e as ErrLike);
              }
            }
          : undefined,
      });
    },
    [notify, fail],
  );

  const info = useCallback((message: string) => showToast({ message }), [showToast]);

  return useMemo(() => ({ ok, fail, info, actorId: active?.id ?? null }), [ok, fail, info, active?.id]);
}
