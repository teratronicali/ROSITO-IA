import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ActiveMemberProvider, type Member } from "@/components/providers/ActiveMemberProvider";
import { QuickAddProvider } from "@/components/providers/QuickAddProvider";
import { AppShell } from "@/components/layout/AppShell";
import { NoAccess } from "@/components/auth/NoAccess";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: ReactNode }) {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  const user = auth.user;
  if (!user) redirect("/login");

  // ¿Ya está vinculado a un integrante? Si no, intenta vincularlo (RPC claim_family_member).
  const { data: linked } = await supabase
    .from("family_members")
    .select("id")
    .eq("auth_user_id", user.id)
    .eq("is_active", true)
    .maybeSingle();

  let memberId = linked?.id ?? null;
  if (!memberId) {
    const { data: claimed, error } = await supabase.rpc("claim_family_member");
    if (error || !claimed) {
      const message = error?.message ?? "";
      const kind = /no est[aá] autorizado/i.test(message)
        ? "unauthorized"
        : /confirma tu correo/i.test(message)
          ? "unconfirmed"
          : "error";
      return <NoAccess kind={kind} email={user.email ?? ""} />;
    }
    memberId = claimed;
  }

  const { data: rows, error: membersError } = await supabase
    .from("family_members")
    .select("id, display_name, role, ring_color, avatar_url, sort_order, birth_date")
    .eq("is_active", true)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });

  if (membersError || !rows) return <NoAccess kind="error" email={user.email ?? ""} />;

  const members: Member[] = rows;

  return (
    <ActiveMemberProvider members={members} sessionMemberId={memberId}>
      <QuickAddProvider>
        <AppShell email={user.email ?? ""}>{children}</AppShell>
      </QuickAddProvider>
    </ActiveMemberProvider>
  );
}
