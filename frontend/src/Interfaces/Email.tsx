import React, { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, Lock } from "lucide-react";
import logoHomey from "@/assets/logo-homey.svg";
import { Button } from "@/components/ui/button";
import { PasswordInput } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/context/ToastContext";
import { apiClient, ApiError } from "@/services/ApiClient";

/**
 * UC-04: Pemicu pengiriman tautan reset ke boundary Email (sesuai Class Diagram hlm. 1).
 */
export async function kirimTautanReset(email: string): Promise<void> {
  await apiClient.kirimTautanReset(email);
}

/**
 * <<boundary>> Email (paket Interfaces — UC-04 Reset Password, SD hlm. 21).
 * Halaman tujuan tautan reset kata sandi dari inbox email administrator untuk
 * mengisi dan menyimpan kata sandi baru lalu kembali ke HalamanLogin.
 */
export function Email() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { tampilkanToast } = useToast();

  const tokenReset = (searchParams.get("token") || "").trim();

  const [nilaiKataSandi, setNilaiKataSandi] = useState("");
  const [nilaiKonfirmasiKataSandi, setNilaiKonfirmasiKataSandi] = useState("");
  const [errKataSandi, setErrKataSandi] = useState("");
  const [errKonfirmasi, setErrKonfirmasi] = useState("");
  const [errUmum, setErrUmum] = useState("");
  const [sedangMenyimpan, setSedangMenyimpan] = useState(false);

  const bukaEmail = () => {
    setErrUmum("");
  };

  const klikTautanReset = () => {
    if (!tokenReset) {
      setErrUmum(
        "Tautan reset kata sandi tidak ditemukan atau tidak valid. Silakan minta tautan baru."
      );
    }
  };

  useEffect(() => {
    bukaEmail();
    klikTautanReset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tokenReset]);

  const inputKataSandiBaru = (kataSandi: string) => {
    setNilaiKataSandi(kataSandi);
    if (errKataSandi) setErrKataSandi("");
    if (errUmum) setErrUmum("");
  };

  const klikSimpan = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrKataSandi("");
    setErrKonfirmasi("");
    setErrUmum("");

    if (!tokenReset) {
      setErrUmum(
        "Tautan reset kata sandi tidak valid. Silakan minta tautan baru."
      );
      return;
    }

    if (!nilaiKataSandi) {
      setErrKataSandi("Kata sandi baru wajib diisi");
      return;
    }
    if (nilaiKataSandi.length < 8) {
      setErrKataSandi("Kata sandi minimal 8 karakter");
      return;
    }
    if (nilaiKataSandi !== nilaiKonfirmasiKataSandi) {
      setErrKonfirmasi("Konfirmasi kata sandi tidak cocok");
      return;
    }

    setSedangMenyimpan(true);
    try {
      const hasil = await apiClient.simpanKataSandiReset({
        token: tokenReset,
        kataSandi: nilaiKataSandi,
        konfirmasiKataSandi: nilaiKonfirmasiKataSandi,
      });
      tampilkanToast(hasil.pesan, "success");
      navigate("/login", { replace: true });
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.message.toLowerCase().includes("cocok")) {
          setErrKonfirmasi(err.message);
        } else if (err.message.toLowerCase().includes("karakter")) {
          setErrKataSandi(err.message);
        } else {
          setErrUmum(err.message);
        }
      } else {
        setErrUmum("Gagal menyimpan kata sandi baru. Silakan coba lagi.");
      }
    } finally {
      setSedangMenyimpan(false);
    }
  };

  return (
    <div className="min-h-screen bg-homey-cream px-4 pt-20 pb-12">
      <Button
        type="button"
        variant="subtle"
        size="sm"
        onClick={() => navigate("/login")}
        className="fixed left-4 top-4 md:left-8 md:top-6 z-10 h-9 px-4"
      >
        <ArrowLeft className="h-4 w-4" strokeWidth={1.6} aria-hidden="true" />
        Kembali ke halaman login
      </Button>

      <div className="mx-auto mt-[6vh] w-full max-w-[440px]">
        <button
          type="button"
          onClick={() => navigate("/login")}
          aria-label="Kembali ke halaman login HOMEY"
          className="mx-auto mb-7 block cursor-pointer rounded-lg focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-homey-forest/20"
        >
          <img
            src={logoHomey}
            alt="HOMEY"
            className="mx-auto block w-[196px] max-w-[65%] h-auto select-none"
          />
        </button>

        <form
          onSubmit={klikSimpan}
          noValidate
          className="rounded-2xl border border-homey-soft-border bg-white p-6 md:p-8 shadow-[0_1px_3px_rgba(24,36,29,0.04)]"
        >
          <h1 className="mb-5 font-sans text-[24px] font-bold leading-tight tracking-[-0.02em] text-homey-dark">
            Atur Kata Sandi Baru
          </h1>

          {errUmum && (
            <div
              role="alert"
              className="mb-5 rounded-xl border border-homey-danger-border bg-homey-danger-tint px-4 py-3 text-[13.5px] font-medium text-homey-danger"
            >
              <p>{errUmum}</p>
              <Link
                to="/reset-password"
                className="mt-2 inline-block text-[13px] font-semibold text-homey-forest underline underline-offset-4 hover:text-homey-forest-hover"
              >
                Minta tautan reset baru
              </Link>
            </div>
          )}

          <div className="mb-4">
            <Label htmlFor="email-sandi-baru" className="mb-2">
              Kata sandi baru
            </Label>
            <PasswordInput
              id="email-sandi-baru"
              name="kataSandi"
              pill
              placeholder="Masukkan kata sandi baru"
              autoComplete="new-password"
              leftIcon={<Lock className="h-4 w-4" strokeWidth={1.6} />}
              value={nilaiKataSandi}
              onChange={(e) => inputKataSandiBaru(e.target.value)}
              hasError={!!errKataSandi}
              aria-describedby={
                errKataSandi ? "err-email-sandi-baru" : undefined
              }
            />
            {errKataSandi && (
              <p
                id="err-email-sandi-baru"
                role="alert"
                className="mt-1.5 pl-4 text-[13px] font-medium text-homey-danger"
              >
                {errKataSandi}
              </p>
            )}
          </div>

          <div className="mb-5">
            <Label htmlFor="email-sandi-konfirmasi" className="mb-2">
              Konfirmasi kata sandi
            </Label>
            <PasswordInput
              id="email-sandi-konfirmasi"
              name="konfirmasiKataSandi"
              pill
              placeholder="Ulangi kata sandi baru"
              autoComplete="new-password"
              leftIcon={<Lock className="h-4 w-4" strokeWidth={1.6} />}
              value={nilaiKonfirmasiKataSandi}
              onChange={(e) => {
                setNilaiKonfirmasiKataSandi(e.target.value);
                if (errKonfirmasi) setErrKonfirmasi("");
              }}
              hasError={!!errKonfirmasi}
              aria-describedby={
                errKonfirmasi ? "err-email-sandi-konfirmasi" : undefined
              }
            />
            {errKonfirmasi && (
              <p
                id="err-email-sandi-konfirmasi"
                role="alert"
                className="mt-1.5 pl-4 text-[13px] font-medium text-homey-danger"
              >
                {errKonfirmasi}
              </p>
            )}
          </div>

          <Button
            type="submit"
            size="lg"
            disabled={!tokenReset}
            isLoading={sedangMenyimpan}
            className="w-full"
          >
            Simpan
          </Button>
        </form>
      </div>
    </div>
  );
}
