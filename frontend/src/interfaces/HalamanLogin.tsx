import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Lock, User } from "lucide-react";
import { IlustrasiKafeHomey } from "@/components/IlustrasiKafeHomey";
import { Button } from "@/components/ui/button";
import { Input, PasswordInput } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/context/AuthContext";
import { ApiError } from "@/services/ApiClient";

export function HalamanLogin() {
  const { masuk } = useAuth();
  const navigate = useNavigate();

  const [namaPengguna, setNamaPengguna] = useState("");
  const [kataSandi, setKataSandi] = useState("");
  const [errNamaPengguna, setErrNamaPengguna] = useState("");
  const [errKataSandi, setErrKataSandi] = useState("");
  const [sedangMemproses, setSedangMemproses] = useState(false);
  const [tampilCatatanColdStart, setTampilCatatanColdStart] = useState(false);
  const [logoGagal, setLogoGagal] = useState(false);

  useEffect(() => {
    if (!sedangMemproses) {
      setTampilCatatanColdStart(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setTampilCatatanColdStart(true);
    }, 4000);
    return () => window.clearTimeout(timer);
  }, [sedangMemproses]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrNamaPengguna("");
    setErrKataSandi("");

    const u = namaPengguna.trim();
    let valid = true;
    if (!u) {
      setErrNamaPengguna("Kolom wajib diisi");
      valid = false;
    }
    if (!kataSandi) {
      setErrKataSandi("Kolom wajib diisi");
      valid = false;
    }
    if (!valid) return;

    setSedangMemproses(true);
    try {
      await masuk({ nama_pengguna: u, kata_sandi: kataSandi });
      navigate("/", { replace: true });
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.message === "Kolom wajib diisi") {
          if (!u) setErrNamaPengguna(err.message);
          if (!kataSandi) setErrKataSandi(err.message);
        } else {
          setErrKataSandi(err.message);
        }
      } else {
        setErrKataSandi("Nama pengguna atau kata sandi tidak sesuai");
      }
    } finally {
      setSedangMemproses(false);
    }
  };

  return (
    <div className="grid min-h-screen grid-cols-1 lg:grid-cols-2 bg-homey-cream">
      {/* Panel Kiri: Form Login (#F2F3EB) */}
      <section className="flex min-h-screen flex-col justify-between bg-homey-cream px-6 py-8 sm:px-10 lg:px-14 lg:py-10">
        {/* Pojok Kiri Atas: Logo HOMEY + Wordmark */}
        <header className="flex items-center gap-2.5">
          {!logoGagal ? (
            <img
              src="/logo-homey-dark.png"
              alt="HOMEY"
              onError={() => setLogoGagal(true)}
              className="block h-9 w-auto select-none"
            />
          ) : (
            <span className="text-[20px] font-bold tracking-[-0.03em] text-homey-forest">
              HOMEY
            </span>
          )}
        </header>

        {/* Tengah Vertikal: Form Masuk (max-width 400px) */}
        <main className="mx-auto my-auto w-full max-w-[400px] py-12">
          <div className="mb-8">
            <h1 className="text-[32px] font-bold leading-[1.15] tracking-[-0.025em] text-homey-dark">
              Masuk
            </h1>
            <p className="mt-2 text-[15px] text-homey-muted">
              Masukkan akun Anda untuk melanjutkan
            </p>
          </div>

          <form onSubmit={handleSubmit} noValidate className="space-y-5">
            <div>
              <Label htmlFor="login-nama-pengguna" className="mb-2">
                Nama pengguna
              </Label>
              <Input
                id="login-nama-pengguna"
                name="nama_pengguna"
                pill
                placeholder="Masukkan nama pengguna"
                autoComplete="username"
                autoCapitalize="off"
                autoCorrect="off"
                spellCheck={false}
                leftIcon={
                  <User className="h-4 w-4" strokeWidth={1.6} />
                }
                value={namaPengguna}
                onChange={(e) => {
                  setNamaPengguna(e.target.value);
                  if (errNamaPengguna) setErrNamaPengguna("");
                }}
                hasError={!!errNamaPengguna}
                aria-describedby={
                  errNamaPengguna ? "err-login-nama-pengguna" : undefined
                }
              />
              {errNamaPengguna && (
                <p
                  id="err-login-nama-pengguna"
                  role="alert"
                  className="mt-1.5 pl-4 text-[13px] font-medium text-homey-danger"
                >
                  {errNamaPengguna}
                </p>
              )}
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between gap-2">
                <Label htmlFor="login-kata-sandi">Kata sandi</Label>
                <Link
                  to="/reset-password"
                  className="text-[13.5px] font-medium text-homey-forest transition-colors duration-150 hover:text-homey-forest-hover hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-homey-forest/30 rounded-sm"
                >
                  Reset kata sandi
                </Link>
              </div>
              <PasswordInput
                id="login-kata-sandi"
                name="kata_sandi"
                pill
                placeholder="Masukkan kata sandi"
                autoComplete="current-password"
                leftIcon={
                  <Lock className="h-4 w-4" strokeWidth={1.6} />
                }
                value={kataSandi}
                onChange={(e) => {
                  setKataSandi(e.target.value);
                  if (errKataSandi) setErrKataSandi("");
                }}
                hasError={!!errKataSandi}
                aria-describedby={
                  errKataSandi ? "err-login-kata-sandi" : undefined
                }
              />
              {errKataSandi && (
                <p
                  id="err-login-kata-sandi"
                  role="alert"
                  className="mt-1.5 pl-4 text-[13px] font-medium text-homey-danger"
                >
                  {errKataSandi}
                </p>
              )}
            </div>

            <div className="pt-1">
              <Button
                type="submit"
                size="lg"
                isLoading={sedangMemproses}
                loadingText="Memproses..."
                className="w-full"
              >
                Masuk
              </Button>
            </div>

            {tampilCatatanColdStart && (
              <p
                role="status"
                aria-live="polite"
                className="text-center text-[12.5px] leading-relaxed text-homey-muted"
              >
                Menghubungkan ke server, mohon tunggu sebentar...
              </p>
            )}

            <p className="pt-2 text-center text-[13.5px] text-homey-muted">
              Karyawan lupa kata sandi? Hubungi administrator
            </p>
          </form>
        </main>

        {/* Penyeimbang ruang bawah agar form tetap persis di tengah vertikal */}
        <div className="h-9" aria-hidden="true" />
      </section>

      {/* Panel Kanan: Visual Art ONLY (Tanpa Tulisan Apa Pun) */}
      <aside
        aria-hidden="true"
        className="hidden lg:flex items-center justify-center border-l border-homey-soft-border bg-[#FCFDF9] p-12 xl:p-16"
      >
        <IlustrasiKafeHomey className="h-auto w-full max-w-[540px]" />
      </aside>
    </div>
  );
}
