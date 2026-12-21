import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Mail } from "lucide-react";
import logoHomey from "@/assets/logo-homey.svg";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/context/ToastContext";
import { apiClient, ApiError } from "@/services/ApiClient";

/**
 * <<boundary>> HalamanResetPassword (paket Interfaces — UC-04 Reset Password).
 * Hanya menerima email administrator terdaftar dan memicu pengiriman tautan reset
 * ke sistem email eksternal (tanpa form ganti kata sandi baru di dalam HOMEY).
 */
export function HalamanResetPassword() {
  const navigate = useNavigate();
  const { tampilkanToast } = useToast();

  const [nilaiEmail, setNilaiEmail] = useState("");
  const [errEmail, setErrEmail] = useState("");
  const [sedangMengirim, setSedangMengirim] = useState(false);

  const tampilPesanEmailTidakTerdaftar = (
    pesan = "Email tidak terdaftar"
  ) => {
    setErrEmail(pesan);
  };

  const inputEmail = (email: string) => {
    setNilaiEmail(email);
    if (errEmail) setErrEmail("");
  };

  const klikKembali = () => {
    navigate("/login");
  };

  const klikKirim = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrEmail("");

    const emailBersih = nilaiEmail.trim();
    if (!emailBersih) {
      tampilPesanEmailTidakTerdaftar("Kolom wajib diisi");
      return;
    }

    setSedangMengirim(true);
    try {
      const hasil = await apiClient.kirimTautanReset(emailBersih);
      tampilkanToast(hasil.pesan, "success");
    } catch (err) {
      if (err instanceof ApiError) {
        tampilPesanEmailTidakTerdaftar(err.message);
      } else {
        tampilPesanEmailTidakTerdaftar("Email tidak terdaftar");
      }
    } finally {
      setSedangMengirim(false);
    }
  };

  const tampilkanKolomEmail = () => (
    <div className="mb-5">
      <Label htmlFor="reset-email" className="mb-2">
        Email
      </Label>
      <Input
        id="reset-email"
        name="email"
        type="email"
        pill
        placeholder="nama@domain.com"
        leftIcon={<Mail className="h-4 w-4" strokeWidth={1.6} />}
        autoComplete="email"
        autoCapitalize="off"
        autoCorrect="off"
        spellCheck={false}
        value={nilaiEmail}
        onChange={(e) => inputEmail(e.target.value)}
        hasError={!!errEmail}
        aria-describedby={errEmail ? "err-reset-email" : undefined}
      />
      {errEmail && (
        <p
          id="err-reset-email"
          role="alert"
          className="mt-1.5 pl-4 text-[13px] font-medium text-homey-danger"
        >
          {errEmail}
        </p>
      )}
    </div>
  );

  const tampil = () => (
    <div className="min-h-screen bg-homey-cream px-4 pt-20 pb-12">
      <Button
        type="button"
        variant="subtle"
        size="sm"
        onClick={klikKembali}
        className="fixed left-4 top-4 md:left-8 md:top-6 z-10 h-9 px-4"
      >
        <ArrowLeft className="h-4 w-4" strokeWidth={1.6} aria-hidden="true" />
        Kembali ke halaman login
      </Button>

      <div className="mx-auto mt-[6vh] w-full max-w-[440px]">
        <button
          type="button"
          onClick={klikKembali}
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
          onSubmit={klikKirim}
          noValidate
          className="rounded-2xl border border-homey-soft-border bg-white p-6 md:p-8 shadow-[0_1px_3px_rgba(24,36,29,0.04)]"
        >
          <h1 className="font-sans text-[24px] font-bold leading-tight tracking-[-0.02em] text-homey-dark">
            Reset Kata Sandi
          </h1>
          <p className="mt-1.5 mb-5 text-[14px] text-homey-muted">
            Masukkan email administrator yang terdaftar
          </p>

          {tampilkanKolomEmail()}

          <Button
            type="submit"
            size="lg"
            isLoading={sedangMengirim}
            className="w-full"
          >
            Kirim
          </Button>
        </form>
      </div>
    </div>
  );

  return tampil();
}
