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
    <div className="relative grid min-h-screen place-items-center bg-homey-cream md:bg-[linear-gradient(90deg,#F7F4EC_50%,#9FB291_50%)] px-5 py-7">
      <span
        aria-hidden="true"
        className="pointer-events-none hidden md:block absolute left-[50px] top-[50px] h-[135px] w-[135px]"
        style={{
          background:
            "radial-gradient(circle, #B9C6AB 10px, transparent 10.5px) 0 0 / 45px 45px",
        }}
      />

      <div className="relative grid w-full max-w-[1040px] md:min-h-[600px] grid-cols-1 md:grid-cols-2 overflow-hidden rounded-[28px] md:rounded-[44px] border border-homey-soft-border shadow-[0_30px_60px_rgba(45,62,48,0.25)]">
        {/* Panel Brand HOMEY */}
        <div className="relative flex min-h-[210px] flex-col items-center justify-center bg-homey-surface p-10 md:p-12">
          <img
            src="/logo-homey-dark.png"
            alt="HOMEY"
            className="block w-[min(250px,70%)] md:w-[min(380px,74%)] h-auto select-none"
          />
          <div
            aria-hidden="true"
            className="hidden md:flex absolute bottom-16 left-16 right-16 flex-col gap-[7px]"
          >
            <span className="block h-[7px] w-full rounded-[4px] bg-[#D9DFCB]" />
            <span className="block h-[7px] w-3/4 rounded-[4px] bg-[#C7D0B8]" />
            <span className="block h-[7px] w-1/2 rounded-[4px] bg-[#B4C0A4]" />
          </div>
        </div>

        {/* Panel Form Login */}
        <form
          onSubmit={handleSubmit}
          noValidate
          className="flex flex-col justify-center bg-homey-dark px-7 py-10 md:px-16 md:py-14 text-[#EEF0E4]"
        >
          <h1 className="sr-only">Masuk ke HOMEY</h1>

          <div className="mb-4">
            <Label
              htmlFor="login-nama-pengguna"
              className="mb-1.5 text-[#EEF0E4]"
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
              className={`rounded-[14px] border-2 border-homey-sage bg-homey-surface px-4 py-3 text-homey-dark ${
                errNamaPengguna ? "border-[#f2a894]" : ""
              }`}
            />
            {errNamaPengguna && (
              <p
                id="err-login-nama-pengguna"
                role="alert"
                className="mt-1 text-[13px] text-[#f2a894]"
              >
                {errNamaPengguna}
              </p>
            )}
          </div>

          <div className="mb-4">
            <Label htmlFor="login-kata-sandi" className="mb-1.5 text-[#EEF0E4]">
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
                className="mt-1 text-[13px] text-[#f2a894]"
              >
                {errKataSandi}
              </p>
            )}
          </div>

          <Button
            type="submit"
            size="lg"
            disabled={sedangMemproses}
            className="mt-2 w-full"
          >
            {sedangMemproses ? "Memproses..." : "Masuk"}
          </Button>

          <p className="mt-6 mb-1.5 text-center text-[13.5px] text-homey-sage">
            Karyawan lupa kata sandi? Hubungi administrator
          </p>

          <Link
            to="/reset-password"
            className="self-center border-b border-homey-sage pb-0.5 text-[14px] text-homey-cream transition-opacity hover:opacity-85 focus-visible:outline focus-visible:outline-2 focus-visible:outline-homey-sage rounded-sm"
          >
            Reset kata sandi
          </Link>
        </form>
      </div>
    </div>
  );
}
