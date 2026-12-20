import { useEffect, useMemo, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Kamera } from "@/Interfaces/Kamera";

interface DialogKameraProps {
  open: boolean;
  kamera?: Kamera;
  onClose: () => void;
  onCapture: (file: File) => void;
  onFallbackFilePicker: () => void;
}

export function DialogKamera({
  open,
  kamera,
  onClose,
  onCapture,
  onFallbackFilePicker,
}: DialogKameraProps) {
  const kameraAktif = useMemo(() => kamera ?? new Kamera(), [kamera]);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [pesanGagal, setPesanGagal] = useState<string | null>(null);
  const [siap, setSiap] = useState(false);

  useEffect(() => {
    if (!open) {
      kameraAktif.klikBatal();
      setSiap(false);
      setPesanGagal(null);
      return;
    }

    let dibatalkan = false;
    async function bukaKameraPerangkat() {
      try {
        await kameraAktif.buka(videoRef.current);
        if (dibatalkan) {
          kameraAktif.klikBatal();
          return;
        }
        setSiap(true);
      } catch (err) {
        if (dibatalkan) return;
        const pesan =
          err instanceof Error
            ? err.message
            : "Izin kamera tidak tersedia atau kamera tidak terdeteksi di perangkat ini.";
        setPesanGagal(pesan);
      }
    }

    void bukaKameraPerangkat();
    return () => {
      dibatalkan = true;
      kameraAktif.klikBatal();
    };
  }, [open, kameraAktif]);

  const prosesAmbilFoto = async () => {
    const video = videoRef.current;
    if (!video) return;
    try {
      const fileTangkapan = await kameraAktif.ambilFoto(video);
      const fileDisimpan = kameraAktif.klikSimpan() ?? fileTangkapan;
      onCapture(fileDisimpan);
      onClose();
    } catch {
      setPesanGagal("Gagal mengambil foto dari kamera.");
    }
  };

  const prosesBatal = () => {
    kameraAktif.klikBatal();
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && prosesBatal()}>
      <DialogContent
        overlayClassName="z-[65]"
        className="z-[65] w-[min(520px,calc(100vw-32px))]"
      >
        <DialogHeader>
          <DialogTitle>Ambil foto</DialogTitle>
          <DialogDescription className="sr-only">
            Kamera untuk mengambil foto barang masuk.
          </DialogDescription>
        </DialogHeader>

        {pesanGagal ? (
          <div className="rounded-xl border border-homey-soft-border bg-homey-cream p-4 text-[14px] text-homey-dark">
            <p className="mb-3">{pesanGagal}</p>
            <Button
              type="button"
              variant="default"
              onClick={() => {
                prosesBatal();
                onFallbackFilePicker();
              }}
            >
              Pilih foto
            </Button>
          </div>
        ) : (
          <div className="relative overflow-hidden rounded-xl border border-homey-soft-border bg-homey-dark">
            <video
              ref={videoRef}
              playsInline
              muted
              className="aspect-video w-full object-cover"
            />
            {!siap && (
              <div
                role="status"
                className="absolute inset-0 flex items-center justify-center gap-2 bg-homey-dark text-[13px] text-homey-soft-tint"
              >
                <Loader2
                  className="h-4 w-4 animate-spin text-homey-sage"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <span>Menyiapkan kamera...</span>
              </div>
            )}
          </div>
        )}

        <DialogFooter>
          <Button type="button" variant="outline" onClick={prosesBatal}>
            Batal
          </Button>
          {!pesanGagal && (
            <Button
              type="button"
              variant="default"
              disabled={!siap}
              onClick={() => void prosesAmbilFoto()}
            >
              Ambil foto
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
