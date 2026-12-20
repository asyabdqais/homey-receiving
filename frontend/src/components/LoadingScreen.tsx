import { useEffect, useState } from "react";
import logoHomey from "@/assets/logo-homey.svg";
import { cn } from "@/lib/utils";

interface LoadingScreenProps {
  active: boolean;
}

/**
 * Layar muat awal (Initial Loading Screen) HOMEY saat verifikasi sesi autentikasi.
 * Memakai transisi fade-out halus (240ms) serta catatan antisipasi cold start (> 4 detik).
 */
export function LoadingScreen({ active }: LoadingScreenProps) {
  const [terpasang, setTerpasang] = useState(active);
  const [tampilCatatanColdStart, setTampilCatatanColdStart] = useState(false);
  const [logoGagal, setLogoGagal] = useState(false);

  useEffect(() => {
    if (active) {
      setTerpasang(true);
      setTampilCatatanColdStart(false);
      const timerColdStart = window.setTimeout(() => {
        setTampilCatatanColdStart(true);
      }, 4000);
      return () => window.clearTimeout(timerColdStart);
    }

    const timerLepas = window.setTimeout(() => {
      setTerpasang(false);
      setTampilCatatanColdStart(false);
    }, 260);
    return () => window.clearTimeout(timerLepas);
  }, [active]);

  if (!terpasang) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy={active}
      className={cn(
        "fixed inset-0 z-[100] grid place-items-center bg-homey-cream px-6 transition-opacity duration-240 ease-homey",
        active ? "opacity-100" : "pointer-events-none opacity-0"
      )}
    >
      <div className="flex w-full max-w-[320px] flex-col items-center text-center">
        {!logoGagal ? (
          <img
            src={logoHomey}
            alt="HOMEY"
            onError={() => setLogoGagal(true)}
            className="mb-6 block h-auto w-[176px] select-none"
          />
        ) : (
          <span className="mb-6 font-sans text-[30px] font-bold tracking-[-0.03em] text-homey-forest">
            HOMEY
          </span>
        )}

        {/* Garis progres horizontal tipis (2.5px) */}
        <div
          aria-hidden="true"
          className="mb-3.5 h-[2.5px] w-44 overflow-hidden rounded-full bg-homey-soft-tint"
        >
          <div className="homey-progress-bar h-full w-1/2 rounded-full bg-homey-forest" />
        </div>

        <p className="text-[13px] font-medium text-homey-muted">
          Memuat sistem...
        </p>

        <div className="mt-2.5 min-h-[20px]">
          <p
            className={cn(
              "text-[12px] leading-relaxed text-homey-muted/90 transition-opacity duration-300 ease-homey",
              tampilCatatanColdStart ? "opacity-100" : "opacity-0"
            )}
          >
            {tampilCatatanColdStart
              ? "Menghubungkan ke server, mohon tunggu sebentar..."
              : ""}
          </p>
        </div>
      </div>
    </div>
  );
}
