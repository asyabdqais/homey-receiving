import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/context/ToastContext";
import { apiClient, ApiError } from "@/services/ApiClient";

export function HalamanResetPassword() {
  const navigate = useNavigate();
  const { tampilkanToast } = useToast();

  const [email, setEmail] = useState("");
  const [errEmail, setErrEmail] = useState("");
  const [pesanSukses, setPesanSukses] = useState("");
  const [sedangMengirim, setSedangMengirim] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrEmail("");
    setPesanSukses("");

    const emailBersih = email.trim();
    if (!emailBersih) {
      setErrEmail("Kolom wajib diisi");
      return;
    }

    setSedangMengirim(true);
    try {
      const hasil = await apiClient.resetPassword(emailBersih);
      setPesanSukses(hasil.message);
      tampilkanToast(hasil.message, "success");
    } catch (err) {
      if (err instanceof ApiError) {
        setErrEmail(err.message);
      } else {
        setErrEmail("Email tidak terdaftar");
      }
    } finally {
      setSedangMengirim(false);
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
            src="/logo-homey-dark.png"
            alt="HOMEY"
            className="mx-auto block w-[196px] max-w-[65%] h-auto select-none"
          />
        </button>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="rounded-2xl border border-homey-soft-border bg-white p-6 md:p-8 shadow-[0_1px_3px_rgba(24,36,29,0.04)]"
        >
          <h1 className="mb-1.5 font-sans text-[24px] font-bold leading-tight tracking-[-0.02em] text-homey-dark">
            Reset Kata Sandi
          </h1>
          <p className="mb-6 text-[14px] text-homey-muted">
            Masukkan email administrator yang terdaftar
          </p>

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
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (errEmail) setErrEmail("");
              }}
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

          {pesanSukses && (
            <div
              role="status"
              className="mb-5 rounded-xl border border-homey-soft-border bg-homey-soft-tint/70 px-4 py-3 text-[13.5px] font-medium text-homey-forest"
            >
              {pesanSukses}
            </div>
          )}

          <Button
            type="submit"
            size="lg"
            isLoading={sedangMengirim}
            loadingText="Mengirim..."
            className="w-full"
          >
            Kirim
          </Button>
        </form>
      </div>
    </div>
  );
}
