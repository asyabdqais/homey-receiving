import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface DialogKameraProps {
  open: boolean;
  onClose: () => void;
  onCapture: (file: File) => void;
  onFallbackFilePicker: () => void;
}

export function DialogKamera({
  open,
  onClose,
  onCapture,
  onFallbackFilePicker,
}: DialogKameraProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [pesanGagal, setPesanGagal] = useState<string | null>(null);
  const [siap, setSiap] = useState(false);

  useEffect(() => {
    if (!open) {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
      setSiap(false);
      setPesanGagal(null);
      return;
    }

    let dibatalkan = false;
    async function mulaiKamera() {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setPesanGagal("Perangkat browser tidak mendukung akses kamera langsung.");
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "environment" },
          audio: false,
        });
        if (dibatalkan) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
          setSiap(true);
        }
      } catch {
        setPesanGagal(
          "Izin kamera tidak tersedia atau kamera tidak terdeteksi di perangkat ini."
        );
      }
    }

    void mulaiKamera();
    return () => {
      dibatalkan = true;
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
    };
  }, [open]);

  const handleAmbilFoto = () => {
    const video = videoRef.current;
    if (!video) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const file = new File([blob], `kamera-homey-${Date.now()}.jpg`, {
          type: "image/jpeg",
        });
        onCapture(file);
        onClose();
      },
      "image/jpeg",
      0.85
    );
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="w-[min(520px,calc(100vw-32px))]">
        <DialogHeader>
          <DialogTitle>Ambil Foto Barang</DialogTitle>
          <DialogDescription>
            Arahkan kamera ke barang masuk, lalu tekan Ambil Foto.
          </DialogDescription>
        </DialogHeader>

        {pesanGagal ? (
          <div className="rounded-[8px] bg-homey-soft-tint p-4 text-[14px] text-homey-dark">
            <p className="mb-3">{pesanGagal}</p>
            <Button
              type="button"
              variant="default"
              onClick={() => {
                onClose();
                onFallbackFilePicker();
              }}
            >
              Gunakan Kamera / Galeri Perangkat
            </Button>
          </div>
        ) : (
          <div className="overflow-hidden rounded-[8px] border border-homey-soft-border bg-homey-dark">
            <video
              ref={videoRef}
              playsInline
              muted
              className="aspect-video w-full object-cover"
            />
          </div>
        )}

        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            Batal
          </Button>
          {!pesanGagal && (
            <Button
              type="button"
              variant="default"
              disabled={!siap}
              onClick={handleAmbilFoto}
            >
              Ambil Foto
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
