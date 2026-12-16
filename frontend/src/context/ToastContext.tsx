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
            "fixed left-1/2 top-[82px] z-[60] max-w-[90vw] -translate-x-1/2 rounded-[8px] px-5 py-3 text-[14.5px] font-medium text-white shadow-[0_6px_20px_rgba(47,58,34,0.25)] transition-all",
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
