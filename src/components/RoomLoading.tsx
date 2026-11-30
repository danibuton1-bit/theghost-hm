import { LoaderCircle, RotateCcw } from "lucide-react";
import { Button } from "./ui/button";

export function RoomLoading({ error, onRetry, onExit }: { error: boolean; onRetry: () => void; onExit?: () => void }) {
  return <div className="absolute inset-0 z-[200] flex flex-col items-center justify-center gap-4 bg-background/95 p-6 text-center" role="status" aria-live="polite">
    {!error && <LoaderCircle className="size-8 animate-spin text-gold motion-reduce:animate-none" />}
    <p className="text-lg font-semibold text-foreground">{error ? "Ruangan gagal dimuat" : "Sedang memuat ruangan..."}</p>
    {error && <Button variant="secondary" onClick={onRetry}><RotateCcw className="size-4" />Coba Lagi</Button>}
    {onExit && <Button variant="ghost" onClick={onExit}>Kembali ke Lobi</Button>}
  </div>;
}