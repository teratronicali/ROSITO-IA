import type { Metadata } from "next";
import { NewPasswordForm } from "@/components/auth/NewPasswordForm";

export const metadata: Metadata = { title: "Nueva contraseña" };

export default function NewPasswordPage() {
  return <NewPasswordForm />;
}
