import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  History,
  Home,
  LogOut,
  Menu,
  Package,
  PlusCircle,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { cn, formatLabelPeran } from "@/lib/utils";

export function NavbarHomey() {
  const { akun, isAdministrator, keluar } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [drawerTerbuka, setDrawerTerbuka] = useState(false);

  useEffect(() => {
    setDrawerTerbuka(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!drawerTerbuka) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDrawerTerbuka(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [drawerTerbuka]);

  if (!akun) return null;

  const isUbahBarang = /^\/barang\/[^/]+\/ubah$/.test(location.pathname);

  const menuItems: Array<{
    key: string;
    label: string;
    path: string;
    aktif: boolean;
    Icon: LucideIcon;
  }> = [
    {
      key: "home",
      label: "Beranda",
      path: "/",
      aktif: location.pathname === "/",
      Icon: Home,
    },
    {
      key: "form",
      label: "Tambah Barang Masuk",
      path: "/barang/tambah",
      aktif: location.pathname === "/barang/tambah",
      Icon: PlusCircle,
    },
    {
      key: "data",
      label: "Data Barang Masuk",
      path: "/data-barang",
      aktif: location.pathname === "/data-barang" || isUbahBarang,
      Icon: Package,
    },
    {
      key: "rw",
      label: "Riwayat",
      path: "/riwayat",
      aktif: location.pathname === "/riwayat",
      Icon: History,
    },
  ];

  if (isAdministrator) {
    menuItems.push({
      key: "acc",
      label: "Kelola Akun",
      path: "/kelola-akun",
      aktif: location.pathname === "/kelola-akun",
      Icon: Users,
    });
  }

  const handleNavigasi = (targetPath: string) => {
    setDrawerTerbuka(false);
    if (targetPath === "/barang/tambah") {
      const asal =
        location.pathname === "/barang/tambah" ? "/" : location.pathname;
      navigate("/barang/tambah", { state: { from: asal } });
      return;
    }
    navigate(targetPath);
  };

  const handleKeluar = async () => {
    setDrawerTerbuka(false);
    await keluar();
    navigate("/login", { replace: true });
  };

  const isiSidebar = (
    <div className="flex h-full flex-col bg-homey-dark text-homey-cream">
      {/* Logo */}
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-homey-cream/10 px-5">
        <button
          type="button"
          onClick={() => handleNavigasi("/")}
          aria-label="Ke Beranda HOMEY"
          className="cursor-pointer rounded-[6px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-homey-sage"
        >
          <img
            src="/logo-homey-light.png"
            alt="HOMEY"
            className="block h-10 w-auto"
          />
        </button>

        <button
          type="button"
          onClick={() => setDrawerTerbuka(false)}
          aria-label="Tutup menu navigasi"
          className="grid h-8 w-8 place-items-center rounded-[6px] text-homey-cream/80 transition-colors duration-150 hover:bg-homey-surface/10 hover:text-homey-cream focus-visible:outline focus-visible:outline-2 focus-visible:outline-homey-sage lg:hidden"
        >
          <X className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
        </button>
      </div>

      {/* Daftar Menu */}
      <nav
        aria-label="Navigasi utama"
        className="flex flex-1 flex-col gap-1 overflow-y-auto px-3 py-4"
      >
        {menuItems.map(({ key, label, path, aktif, Icon }) => (
          <button
            key={key}
            type="button"
            onClick={() => handleNavigasi(path)}
            aria-current={aktif ? "page" : undefined}
            className={cn(
              "flex h-10 w-full items-center gap-3 rounded-[8px] px-3 text-left text-[14px] font-medium transition-colors duration-150 cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-homey-sage",
              aktif
                ? "bg-homey-cream text-homey-dark font-semibold"
                : "text-homey-cream/85 hover:bg-homey-surface/10 hover:text-homey-cream"
            )}
          >
            <Icon
              className={cn(
                "h-4 w-4 shrink-0",
                aktif ? "text-homey-dark" : "text-homey-sage"
              )}
              strokeWidth={1.5}
              aria-hidden="true"
            />
            <span className="truncate">{label}</span>
          </button>
        ))}
      </nav>

      {/* Info Pengguna & Keluar */}
      <div className="shrink-0 border-t border-homey-cream/10 p-4">
        <div className="mb-3 flex flex-col px-1 leading-tight">
          <strong className="truncate text-[14px] font-medium text-homey-cream">
            {akun.nama_lengkap}
          </strong>
          <small className="mt-0.5 text-[12px] text-homey-soft-tint">
            {formatLabelPeran(akun.peran)}
          </small>
        </div>

        <Button
          type="button"
          variant="headerLogout"
          size="sm"
          className="h-9 w-full justify-start px-3"
          onClick={handleKeluar}
        >
          <LogOut className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
          Keluar
        </Button>
      </div>
    </div>
  );

  return (
    <>
      {/* Header Mobile (< lg) */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b-2 border-homey-sage bg-homey-dark px-4 text-homey-cream lg:hidden">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setDrawerTerbuka(true)}
            aria-label="Buka menu navigasi"
            aria-expanded={drawerTerbuka}
            className="grid h-9 w-9 place-items-center rounded-[8px] text-homey-cream transition-colors duration-150 hover:bg-homey-surface/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-homey-sage"
          >
            <Menu className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => handleNavigasi("/")}
            aria-label="Ke Beranda HOMEY"
            className="cursor-pointer rounded-[6px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-homey-sage"
          >
            <img
              src="/logo-homey-light.png"
              alt="HOMEY"
              className="block h-9 w-auto"
            />
          </button>
        </div>

        <span className="truncate text-right text-[13px] font-medium text-homey-soft-tint">
          {akun.nama_lengkap}
        </span>
      </header>

      {/* Drawer Mobile (< lg) */}
      {drawerTerbuka && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            aria-hidden="true"
            onClick={() => setDrawerTerbuka(false)}
            className="fixed inset-0 bg-[#2D3E30]/45 backdrop-blur-[2px]"
          />
          <aside
            aria-label="Sidebar navigasi"
            className="fixed inset-y-0 left-0 z-10 w-64 border-r-4 border-homey-sage shadow-[0_8px_24px_rgba(45,62,48,0.2)]"
          >
            {isiSidebar}
          </aside>
        </div>
      )}

      {/* Sidebar Desktop (>= lg) */}
      <aside
        aria-label="Sidebar navigasi"
        className="hidden lg:sticky lg:top-0 lg:block lg:h-screen lg:w-64 lg:shrink-0 lg:border-r-4 lg:border-homey-sage"
      >
        {isiSidebar}
      </aside>
    </>
  );
}
