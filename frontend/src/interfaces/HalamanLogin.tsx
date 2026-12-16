import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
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
    <div className="grid min-h-screen place-items-center bg-homey-cream px-4 py-8">
      <div className="grid w-full max-w-[960px] md:min-h-[560px] grid-cols-1 md:grid-cols-2 overflow-hidden rounded-[20px] border border-homey-soft-border bg-homey-surface shadow-[0_8px_24px_rgba(45,62,48,0.08)]">
        {/* Panel Brand HOMEY */}
        <div className="flex min-h-[200px] flex-col items-center justify-center gap-4 bg-homey-surface p-8 md:p-12 text-center">
          <img
            src="/logo-homey-dark.png"
            alt="HOMEY"
            className="block w-[min(220px,68%)] md:w-[min(320px,76%)] h-auto select-none"
          />
          <p className="max-w-[280px] text-[14px] leading-relaxed text-homey-muted">
            Sistem pencatatan dan pemantauan penerimaan barang masuk
          </p>
        </div>

        {/* Panel Form Login */}
        <form
          onSubmit={handleSubmit}
          noValidate
          className="flex flex-col justify-center bg-homey-dark px-6 py-10 md:px-12 md:py-12 text-homey-cream"
        >
          <h1 className="mb-6 font-heading text-[26px] font-medium leading-[1.2] tracking-[-0.01em] text-homey-cream">
            Masuk ke HOMEY
          </h1>

          <div className="mb-4">
            <Label
              htmlFor="login-nama-pengguna"
              className="mb-1.5 text-homey-cream"
            >
              Nama pengguna
            </Label>
            <Input
              id="login-nama-pengguna"
              name="nama_pengguna"
              autoComplete="username"
              autoCapitalize="off"
              autoCorrect="off"
              spellCheck={false}
              value={namaPengguna}
              onChange={(e) => {
                setNamaPengguna(e.target.value);
                if (errNamaPengguna) setErrNamaPengguna("");
              }}
              hasError={!!errNamaPengguna}
              aria-describedby={
                errNamaPengguna ? "err-login-nama-pengguna" : undefined
              }
              className={`h-12 rounded-[8px] border border-homey-sage bg-homey-surface px-4 text-homey-dark focus-visible:border-homey-cream focus-visible:outline-homey-sage ${
                errNamaPengguna ? "border-[#f2a894]" : ""
              }`}
            />
            {errNamaPengguna && (
              <p
                id="err-login-nama-pengguna"
                role="alert"
                className="mt-1.5 text-[13px] text-[#f2a894]"
              >
                {errNamaPengguna}
              </p>
            )}
          </div>

          <div className="mb-6">
            <Label htmlFor="login-kata-sandi" className="mb-1.5 text-homey-cream">
              Kata sandi
            </Label>
            <PasswordInput
              id="login-kata-sandi"
              name="kata_sandi"
              autoComplete="current-password"
              variantStyle="login"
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
                className="mt-1.5 text-[13px] text-[#f2a894]"
              >
                {errKataSandi}
              </p>
            )}
          </div>

          <Button
            type="submit"
            variant="loginPrimary"
            size="lg"
            disabled={sedangMemproses}
            className="w-full"
          >
            {sedangMemproses ? "Memproses..." : "Masuk"}
          </Button>

          <p className="mt-6 mb-2 text-center text-[13px] text-homey-soft-tint">
            Karyawan lupa kata sandi? Hubungi administrator
          </p>

          <Link
            to="/reset-password"
            className="self-center border-b border-homey-sage pb-0.5 text-[14px] text-homey-cream transition-colors duration-150 hover:text-homey-soft-tint focus-visible:outline focus-visible:outline-2 focus-visible:outline-homey-sage rounded-sm"
          >
            Reset kata sandi
          </Link>
        </form>
      </div>
    </div>
  );
}
