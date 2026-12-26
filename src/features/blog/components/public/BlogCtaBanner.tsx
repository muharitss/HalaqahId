import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

export function BlogCtaBanner() {
  return (
    <section
      aria-label="Ajakan mencoba HalaqahId"
      className="flex flex-col gap-6 rounded-2xl border border-border/80 bg-[#F7F9F5] p-6 dark:bg-muted/30 sm:p-10 lg:flex-row lg:items-center lg:justify-between lg:gap-10"
    >
      <div className="max-w-2xl space-y-3">
        <p className="mt-0 text-xs font-semibold uppercase tracking-[0.08em] text-[#3B6806] dark:text-primary">
          Platform Manajemen Tahfidz
        </p>
        <h2 className="font-display text-2xl font-semibold leading-tight tracking-tight text-[#141A14] dark:text-foreground sm:text-[28px]">
          Kelola setoran dan laporan hafalan lebih rapi bersama HalaqahId
        </h2>
        <p className="mt-0 text-[15px] leading-relaxed text-[#5E685C] dark:text-muted-foreground">
          Digitalisasi mutabaah harian, absensi halaqah, hingga rapor wali santri dalam satu sistem yang tenang.
        </p>
      </div>

      <div className="flex flex-col gap-3 shrink-0 sm:flex-row sm:items-center">
        <Button
          asChild
          size="lg"
          className="h-11 rounded-lg bg-[#4A7F0A] px-5 text-[15px] font-medium text-white shadow-none hover:bg-[#3F6D08] dark:bg-primary dark:text-primary-foreground dark:hover:bg-primary/90"
        >
          <Link to="/register-tenant">Uji Coba Gratis</Link>
        </Button>
        <Button
          asChild
          variant="outline"
          size="lg"
          className="h-11 rounded-lg border-border/80 bg-background px-5 text-[15px] font-medium text-[#141A14] shadow-none hover:bg-muted/50 dark:text-foreground"
        >
          <Link to="/features">Lihat Fitur</Link>
        </Button>
      </div>
    </section>
  );
}
