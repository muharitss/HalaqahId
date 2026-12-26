import { ArrowLeft, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface BlogPaginationProps {
  currentPage: number;
  totalPages: number;
  pages: number[];
  onPageChange: (page: number) => void;
}

export function BlogPagination({
  currentPage,
  totalPages,
  pages,
  onPageChange,
}: BlogPaginationProps) {
  if (totalPages <= 1) return null;

  const firstVisible = pages[0] ?? 1;
  const lastVisible = pages[pages.length - 1] ?? totalPages;

  return (
    <nav
      aria-label="Navigasi halaman artikel"
      className="flex items-center justify-between gap-4 border-t border-border/80 pt-6"
    >
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={() => onPageChange(currentPage - 1)}
        disabled={currentPage <= 1}
        aria-label="Halaman sebelumnya"
        className="h-9 gap-2 px-3 text-[15px] font-medium text-[#141A14] hover:bg-[#F7F9F5] disabled:text-[#5E685C] dark:text-foreground dark:hover:bg-muted/40"
      >
        <ArrowLeft className="size-4" />
        <span className="hidden sm:inline">Sebelumnya</span>
      </Button>

      <div className="hidden items-center gap-1.5 sm:flex">
        {firstVisible > 1 && (
          <>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => onPageChange(1)}
              className="size-9 rounded-full text-sm font-medium text-[#3D453C] hover:bg-[#F7F9F5] dark:text-muted-foreground dark:hover:bg-muted/40"
            >
              1
            </Button>
            {firstVisible > 2 && (
              <span className="px-1 text-sm text-[#5E685C] dark:text-muted-foreground">…</span>
            )}
          </>
        )}

        {pages.map((pageNum) => {
          const isCurrent = pageNum === currentPage;
          return (
            <Button
              key={pageNum}
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => onPageChange(pageNum)}
              aria-current={isCurrent ? "page" : undefined}
              className={cn(
                "size-9 rounded-full text-sm font-medium",
                isCurrent
                  ? "bg-[#141A14] text-white hover:bg-[#141A14]/90 hover:text-white dark:bg-foreground dark:text-background dark:hover:bg-foreground/90"
                  : "text-[#3D453C] hover:bg-[#F7F9F5] dark:text-muted-foreground dark:hover:bg-muted/40"
              )}
            >
              {pageNum}
            </Button>
          );
        })}

        {lastVisible < totalPages && (
          <>
            {lastVisible < totalPages - 1 && (
              <span className="px-1 text-sm text-[#5E685C] dark:text-muted-foreground">…</span>
            )}
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => onPageChange(totalPages)}
              className="size-9 rounded-full text-sm font-medium text-[#3D453C] hover:bg-[#F7F9F5] dark:text-muted-foreground dark:hover:bg-muted/40"
            >
              {totalPages}
            </Button>
          </>
        )}
      </div>

      <span className="text-xs font-medium text-[#3D453C] dark:text-muted-foreground sm:hidden">
        Halaman {currentPage} dari {totalPages}
      </span>

      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={() => onPageChange(currentPage + 1)}
        disabled={currentPage >= totalPages}
        aria-label="Halaman berikutnya"
        className="h-9 gap-2 px-3 text-[15px] font-medium text-[#141A14] hover:bg-[#F7F9F5] disabled:text-[#5E685C] dark:text-foreground dark:hover:bg-muted/40"
      >
        <span className="hidden sm:inline">Berikutnya</span>
        <ArrowRight className="size-4" />
      </Button>
    </nav>
  );
}
