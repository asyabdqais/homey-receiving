import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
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
        className="fixed left-4 top-4 md:left-8 md:top-6 z-10 h-9 px-3"
      >
        <ArrowLeft className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
        Kembali ke halaman login
      </Button>

      <div className="mx-auto mt-[6vh] w-full max-w-[440px]">
        <button
          type="button"
          onClick={() => navigate("/login")}
          aria-label="Kembali ke halaman login HOMEY"
          className="mx-auto mb-6 block cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-homey-sage rounded-[6px]"
        >
          <img
            src="/logo-homey-dark.png"
            alt="HOMEY"
            className="mx-auto block w-[220px] max-w-[70%] h-auto"
          />
        </button>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="rounded-[12px] border border-homey-soft-border border-t-4 border-t-homey-sage bg-homey-surface p-6 shadow-[0_1px_2px_rgba(45,62,48,0.04)]"
        >
          <h1 className="mb-4 font-heading text-[24px] font-medium leading-[1.2] tracking-[-0.01em] text-homey-dark">
            Reset Kata Sandi
          </h1>

          <div className="mb-4">
            <Label htmlFor="reset-email" className="mb-1.5">
              Email
            </Label>
            <Input
              id="reset-email"
              name="email"
              type="email"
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
                className="mt-1.5 text-[13px] text-homey-danger"
              >
                {errEmail}
              </p>
            )}
          </div>

          {pesanSukses && (
            <div
              role="status"
              className="mb-4 rounded-[8px] border border-homey-soft-border bg-homey-soft-tint px-3.5 py-2.5 text-[14px] text-homey-dark"
            >
              {pesanSukses}
            </div>
          )}

          <Button
            type="submit"
            disabled={sedangMengirim}
            className="w-full"
          >
            {sedangMengirim ? "Mengirim..." : "Kirim"}
          </Button>
        </form>
      </div>
    </div>
  );
}
