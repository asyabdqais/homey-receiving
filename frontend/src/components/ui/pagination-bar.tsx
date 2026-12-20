import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface PaginationBarProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  onPrevious?: () => void;
  onNext?: () => void;
}

export function PaginationBar({
  currentPage,
  totalPages,
  onPageChange,
  onPrevious,
  onNext,
}: PaginationBarProps) {
  if (totalPages < 2) return null;

  const pages = Array.from({ length: totalPages }, (_, idx) => idx + 1);

  return (
    <nav
      aria-label="Navigasi halaman"
      className="mt-8 flex flex-wrap items-center justify-center gap-2"
    >
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={currentPage <= 1}
        onClick={() =>
          onPrevious ? onPrevious() : onPageChange(currentPage - 1)
        }
      >
        Sebelumnya
      </Button>

      {pages.map((p) => {
        const aktif = p === currentPage;
        return (
          <Button
            key={p}
            type="button"
            variant={aktif ? "default" : "outline"}
            size="sm"
            aria-current={aktif ? "page" : undefined}
            className={cn("min-w-[34px] px-0 tabular-nums", aktif && "font-semibold")}
            onClick={() => onPageChange(p)}
          >
            {p}
          </Button>
        );
      })}

      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={currentPage >= totalPages}
        onClick={() => (onNext ? onNext() : onPageChange(currentPage + 1))}
      >
        Berikutnya
      </Button>
    </nav>
  );
}
