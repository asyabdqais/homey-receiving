/**
 * <<boundary>> Kamera (paket Interfaces) sesuai Class Diagram & Sequence Diagram UC-03 A1.
 * Mengelola siklus hidup kamera browser (`MediaStream`), pengambilan foto ke berkas JPEG,
 * konfirmasi simpan tangkapan, dan pembatalan/penutupan stream kamera.
 */
export class Kamera {
  private stream: MediaStream | null = null;
  private fotoTangkapan: File | null = null;

  /**
   * UC-03 A1: Membuka kamera perangkat dan menautkannya ke elemen <video> jika disediakan.
   */
  public async buka(videoElement?: HTMLVideoElement | null): Promise<MediaStream> {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      throw new Error(
        "Perangkat browser tidak mendukung akses kamera langsung."
      );
    }

    this.klikBatal();

    let stream: MediaStream;
    try {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" } },
          audio: false,
        });
      } catch {
        stream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: false,
        });
      }
    } catch {
      throw new Error(
        "Izin kamera tidak tersedia atau kamera tidak terdeteksi di perangkat ini."
      );
    }

    this.stream = stream;

    if (videoElement) {
      videoElement.muted = true;
      videoElement.playsInline = true;
      videoElement.autoplay = true;
      videoElement.srcObject = stream;

      await new Promise<void>((resolve) => {
        if (videoElement.readyState >= 2 && videoElement.videoWidth > 0) {
          resolve();
          return;
        }
        let selesai = false;
        const akhiri = () => {
          if (selesai) return;
          selesai = true;
          videoElement.removeEventListener("loadeddata", akhiri);
          videoElement.removeEventListener("loadedmetadata", akhiri);
          window.clearTimeout(timer);
          resolve();
        };
        const timer = window.setTimeout(akhiri, 2500);
        videoElement.addEventListener("loadeddata", akhiri, { once: true });
        videoElement.addEventListener("loadedmetadata", akhiri, { once: true });
      });

      try {
        await videoElement.play();
      } catch {
        // Abaikan jika browser sudah memutar stream via autoplay
      }
    }
    return stream;
  }

  /**
   * UC-03 A1: Mengambil satu frame foto dari elemen <video> menjadi objek File JPEG.
   */
  public async ambilFoto(videoElement: HTMLVideoElement): Promise<File> {
    if (
      !videoElement.srcObject ||
      videoElement.videoWidth <= 0 ||
      videoElement.videoHeight <= 0
    ) {
      throw new Error("Pratinjau kamera belum siap.");
    }
    const canvas = document.createElement("canvas");
    canvas.width = videoElement.videoWidth;
    canvas.height = videoElement.videoHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Gagal menyiapkan kanvas pengambilan foto.");
    }
    ctx.drawImage(videoElement, 0, 0, canvas.width, canvas.height);

    const file = await new Promise<File>((resolve, reject) => {
      canvas.toBlob(
        (blob) => {
          if (!blob) {
            reject(new Error("Gagal menangkap foto dari kamera."));
            return;
          }
          resolve(
            new File([blob], `kamera-homey-${Date.now()}.jpg`, {
              type: "image/jpeg",
            })
          );
        },
        "image/jpeg",
        0.85
      );
    });

    this.fotoTangkapan = file;
    return file;
  }

  /**
   * Mengonfirmasi hasil tangkapan foto dan menghentikan stream kamera.
   */
  public klikSimpan(): File | null {
    const hasil = this.fotoTangkapan;
    this.hentikanStream();
    this.fotoTangkapan = null;
    return hasil;
  }

  /**
   * Membatalkan pengambilan foto dan menghentikan seluruh track kamera aktif.
   */
  public klikBatal(): void {
    this.hentikanStream();
    this.fotoTangkapan = null;
  }

  private hentikanStream(): void {
    if (this.stream) {
      this.stream.getTracks().forEach((track) => track.stop());
      this.stream = null;
    }
  }
}
