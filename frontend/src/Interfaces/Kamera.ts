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

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
        audio: false,
      });
      this.stream = stream;

      if (videoElement) {
        videoElement.srcObject = stream;
        await videoElement.play();
      }
      return stream;
    } catch {
      throw new Error(
        "Izin kamera tidak tersedia atau kamera tidak terdeteksi di perangkat ini."
      );
    }
  }

  /**
   * UC-03 A1: Mengambil satu frame foto dari elemen <video> menjadi objek File JPEG.
   */
  public async ambilFoto(videoElement: HTMLVideoElement): Promise<File> {
    const canvas = document.createElement("canvas");
    canvas.width = videoElement.videoWidth || 1280;
    canvas.height = videoElement.videoHeight || 720;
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
