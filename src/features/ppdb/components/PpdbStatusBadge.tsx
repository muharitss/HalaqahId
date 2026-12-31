import { cn } from "@/lib/utils";
import type { StatusPendaftarPpdb } from "../types/ppdb.types";

const STATUS_CONFIG: Record<
  StatusPendaftarPpdb,
  { label: string; badgeClass: string; dotClass: string }
> = {
  BARU_MASUK: {
    label: "Baru Masuk",
    badgeClass: "bg-muted text-foreground border-border",
    dotClass: "bg-muted-foreground",
  },
  DAFTAR_TUNGGU: {
    label: "Daftar Tunggu",
    badgeClass: "bg-muted text-muted-foreground border-border",
    dotClass: "bg-muted-foreground",
  },
  PERLU_REVISI_BERKAS: {
    label: "Perlu Revisi",
    badgeClass: "bg-destructive/10 text-destructive border-destructive/30",
    dotClass: "bg-destructive",
  },
  BERKAS_TERVERIFIKASI: {
    label: "Terverifikasi",
    badgeClass: "bg-[#e2f6d4] text-[#336400] border-[#a3d977] dark:bg-primary/20 dark:text-primary dark:border-primary/40",
    dotClass: "bg-[#336400] dark:bg-primary",
  },
  TERJADWAL_TES: {
    label: "Terjadwal Tes",
    badgeClass: "bg-background text-[#336400] border-[#5ea500] dark:text-primary dark:border-primary",
    dotClass: "bg-[#5ea500] dark:bg-primary",
  },
  SELESAI_TES: {
    label: "Selesai Tes",
    badgeClass: "bg-muted text-foreground border-border",
    dotClass: "bg-foreground",
  },
  LULUS: {
    label: "Lulus",
    badgeClass: "bg-[#e2f6d4] text-[#336400] border-[#a3d977] dark:bg-primary/20 dark:text-primary dark:border-primary/40 font-semibold",
    dotClass: "bg-[#336400] dark:bg-primary",
  },
  CADANGAN: {
    label: "Cadangan",
    badgeClass: "bg-muted/70 text-muted-foreground border-border",
    dotClass: "bg-muted-foreground",
  },
  TIDAK_LULUS: {
    label: "Tidak Lulus",
    badgeClass: "bg-background text-muted-foreground border-border",
    dotClass: "bg-muted-foreground/60",
  },
  TERKONVERSI: {
    label: "Terkonversi",
    badgeClass: "bg-[#477e00] text-white border-[#477e00] font-semibold",
    dotClass: "bg-white",
  },
};

export function getPpdbStatusLabel(status: StatusPendaftarPpdb): string {
  return STATUS_CONFIG[status]?.label || status;
}

export function PpdbStatusBadge({
  status,
  className,
}: {
  status: StatusPendaftarPpdb;
  className?: string;
}) {
  const cfg = STATUS_CONFIG[status] || STATUS_CONFIG.BARU_MASUK;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap",
        cfg.badgeClass,
        className
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full shrink-0", cfg.dotClass)} aria-hidden />
      <span>{cfg.label}</span>
    </span>
  );
}
