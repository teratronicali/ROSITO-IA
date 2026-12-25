import type { ReactNode } from "react";
import { Logo, Wordmark } from "@/components/ui/Logo";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main className="relative mx-auto flex min-h-dvh w-full max-w-[1040px] flex-col justify-center gap-6 px-4 py-8 md:flex-row md:items-stretch md:gap-8 md:px-8">
      <section className="hero-card relative hidden flex-1 flex-col justify-between overflow-hidden p-9 md:flex">
        <div className="flex items-center gap-3">
          <Logo size={48} />
          <Wordmark className="title text-2xl tracking-[-.03em]" />
        </div>
        <div>
          <h2 className="title text-[34px] leading-[1.15] text-white">El centro de control de tu hogar</h2>
          <p className="mt-4 max-w-[34ch] text-[15px] text-white/80">
            Comidas de las perras, aseo, mercado, finanzas y calendario, sincronizados en la tablet y en el celular.
          </p>
        </div>
      </section>

      <section className="flex w-full flex-col justify-center md:max-w-[440px]">
        <div className="mb-6 flex items-center justify-center gap-3 md:hidden">
          <Logo size={44} />
          <Wordmark className="title text-2xl tracking-[-.03em]" />
        </div>
        {children}
      </section>
    </main>
  );
}
