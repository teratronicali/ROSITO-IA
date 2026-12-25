"use client";

import { useMemo } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Sb } from "@/lib/supabase/types";

/** Cliente de navegador (clave pública + sesión del usuario → RLS). */
export function useSupabase(): Sb {
  return useMemo(() => createClient(), []);
}
