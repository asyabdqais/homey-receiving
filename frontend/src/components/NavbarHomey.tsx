import { useLocation, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { cn, formatLabelPeran } from "@/lib/utils";

export function NavbarHomey() {
  const { akun, isAdministrator, keluar } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  if (!akun) return null;

  const isUbahBarang = /^\/barang\/[^/]+\/ubah$/.test(location.pathname);

  const menuItems: Array<{
    key: string;
    label: string;
    path: string;
    aktif: boolean;
  }> = [
    {
      key: "home",
      label: "Beranda",
      path: "/",
      aktif: location.pathname === "/",
    },
    {
      key: "form",
      label: "Tambah Barang Masuk",
      path: "/barang/tambah",
      aktif: location.pathname === "/barang/tambah",
    },
    {
      key: "data",
      label: "Data Barang Masuk",
      path: "/data-barang",
      aktif: location.pathname === "/data-barang" || isUbahBarang,
    },
    {
      key: "rw",
      label: "Riwayat",
      path: "/riwayat",
      aktif: location.pathname === "/riwayat",
    },
  ];

  if (isAdministrator) {
    menuItems.push({
      key: "acc",
      label: "Kelola Akun",
      path: "/kelola-akun",
      aktif: location.pathname === "/kelola-akun",
    });
  }

  const handleNavigasi = (targetPath: string) => {
    if (targetPath === "/barang/tambah") {
      const asal =
        location.pathname === "/barang/tambah" ? "/" : location.pathname;
      navigate("/barang/tambah", { state: { from: asal } });
      return;
    }
    navigate(targetPath);
  };

  const handleKeluar = async () => {
    await keluar();
    navigate("/login", { replace: true });
  };

  return (
    <header className="sticky top-0 z-30 flex h-[66px] items-center gap-4 md:gap-9 border-b-4 border-homey-sage bg-homey-dark px-4 md:px-10 text-homey-cream">
      <button
        type="button"
        onClick={() => navigate("/")}
        aria-label="Ke Beranda HOMEY"
        className="shrink-0 cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-homey-sage rounded"
      >
        <img
          src="/logo-homey-light.png"
          alt="HOMEY"
          className="block h-[42px] md:h-[46px] w-auto"
        />
      </button>

      <nav
        aria-label="Navigasi utama"
        className="flex h-full min-w-0 items-end gap-0.5 overflow-x-auto"
      >
        {menuItems.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => handleNavigasi(item.path)}
            aria-current={item.aktif ? "page" : undefined}
            className={cn(
              "whitespace-nowrap rounded-t-[8px] px-4 pt-2.5 pb-3 text-[15px] font-medium transition-colors cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-homey-sage",
              item.aktif
                ? "bg-homey-cream text-homey-dark font-semibold"
                : "text-homey-cream hover:bg-homey-surface/15"
            )}
          >
            {item.label}
          </button>
        ))}
      </nav>

      <div className="ml-auto flex shrink-0 items-center gap-3.5 whitespace-nowrap">
        <span className="hidden sm:flex flex-col text-right leading-tight">
          <strong className="text-[14.5px] font-semibold text-homey-cream">
            {akun.nama_lengkap}
          </strong>
          <small className="text-[12.5px] text-homey-soft-tint">
            {formatLabelPeran(akun.peran)}
          </small>
        </span>
        <Button
          type="button"
          variant="headerLogout"
          className="px-4 py-1.5"
          onClick={handleKeluar}
        >
          Keluar
        </Button>
      </div>
    </header>
  );
}
