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
            "fixed left-1/2 top-16 lg:top-6 z-[60] max-w-[90vw] -translate-x-1/2 rounded-[8px] px-5 py-3 text-[14px] font-medium text-homey-surface shadow-[0_8px_24px_rgba(45,62,48,0.16)] transition-[opacity,transform] duration-200 ease-homey",
            toast.tipe === "success" ? "bg-homey-dark" : "bg-homey-danger"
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
