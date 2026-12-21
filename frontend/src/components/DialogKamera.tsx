import { useEffect, useMemo, useState } from "react";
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
  const [videoEl, setVideoEl] = useState<HTMLVideoElement | null>(null);
  const [pesanGagal, setPesanGagal] = useState<string | null>(null);
  const [siap, setSiap] = useState(false);

  useEffect(() => {
    if (!open) {
      kameraAktif.klikBatal();
      if (videoEl) {
        videoEl.srcObject = null;
      }
      setSiap(false);
      setPesanGagal(null);
      return;
    }

    if (!videoEl) return;

    let dibatalkan = false;
    setSiap(false);
    setPesanGagal(null);

    async function bukaKameraPerangkat(elemenVideo: HTMLVideoElement) {
      try {
        await kameraAktif.buka(elemenVideo);
        if (dibatalkan) {
          kameraAktif.klikBatal();
          elemenVideo.srcObject = null;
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

    void bukaKameraPerangkat(videoEl);
    return () => {
      dibatalkan = true;
      kameraAktif.klikBatal();
      videoEl.srcObject = null;
    };
  }, [open, videoEl, kameraAktif]);

  const prosesAmbilFoto = async () => {
    if (!videoEl) return;
    try {
      const fileTangkapan = await kameraAktif.ambilFoto(videoEl);
      const fileDisimpan = kameraAktif.klikSimpan() ?? fileTangkapan;
      videoEl.srcObject = null;
      onCapture(fileDisimpan);
      onClose();
    } catch {
      setPesanGagal("Gagal mengambil foto dari kamera.");
    }
  };

  const prosesBatal = () => {
    kameraAktif.klikBatal();
    if (videoEl) {
      videoEl.srcObject = null;
    }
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
              ref={setVideoEl}
              autoPlay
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
