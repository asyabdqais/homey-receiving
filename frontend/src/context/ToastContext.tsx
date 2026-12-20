import React, { createContext, useCallback, useContext, useState } from "react";
import { cn } from "@/lib/utils";

type TipeToast = "success" | "error";

interface ItemToast {
  id: number;
  pesan: string;
  tipe: TipeToast;
}

interface ToastContextValue {
  tampilkanToast: (pesan: string, tipe?: TipeToast) => void;
}

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toast, setToast] = useState<ItemToast | null>(null);

  const tampilkanToast = useCallback(
    (pesan: string, tipe: TipeToast = "error") => {
      const id = Date.now();
      setToast({ id, pesan, tipe });
      window.setTimeout(() => {
        setToast((curr) => (curr && curr.id === id ? null : curr));
      }, 4500);
    },
    []
  );

  return (
    <ToastContext.Provider value={{ tampilkanToast }}>
      {children}
      {toast && (
        <div
          role={toast.tipe === "error" ? "alert" : "status"}
          aria-live={toast.tipe === "error" ? "assertive" : "polite"}
          className={cn(
            "fixed left-1/2 top-16 lg:top-6 z-[70] max-w-[90vw] -translate-x-1/2 rounded-full px-5 py-2.5 text-[14px] font-medium text-white shadow-[0_10px_28px_rgba(24,36,29,0.18)] transition-[opacity,transform] duration-200 ease-homey",
            toast.tipe === "success" ? "bg-homey-forest" : "bg-homey-danger"
          )}
        >
          {toast.pesan}
        </div>
      )}
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToast harus dipakai di dalam ToastProvider.");
  }
  return ctx;
}
