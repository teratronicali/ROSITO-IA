import { RefreshCw, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { IconBubble } from "@/components/ui/Card";

export function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div role="alert" className="glass-card flex flex-col items-center px-6 py-12 text-center">
      <IconBubble tone="red" size={64}>
        <TriangleAlert size={30} aria-hidden="true" />
      </IconBubble>
      <h2 className="title mt-4 text-xl tracking-[-.02em]">No pudimos cargar esto</h2>
      <p className="mt-1.5 max-w-[46ch] text-sm text-ink-2">{message}</p>
      <Button variant="blue" onClick={onRetry} className="mt-5" icon={<RefreshCw size={17} aria-hidden="true" />}>
        Reintentar
      </Button>
    </div>
  );
}
