import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CheckCircle2,
  Copy,
  ExternalLink,
  History,
  Loader2,
  MessageCircle,
  Phone,
  Send,
  User,
} from "lucide-react";
import { toast } from "sonner";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { getErrorMessage } from "@/utils/error";
import { setoranService } from "../api/services/setoranService";
import { formatSetoranMateri } from "../utils/formatSetoranMateri";
import {
  buildKabarWaliMessage,
  buildWhatsAppShareUrl,
} from "../utils/ustadzWorkflowHelpers";
import type {
  JenisKontenSetoran,
  KabarWaliDeliveryMode,
  KabarWaliTemplateType,
  WorkspacePrimaryWali,
  WorkspaceSetoranSnapshot,
  WorkspaceTargetProgress,
} from "../types";

export interface KabarWaliTarget {
  id_santri: number;
  nama_santri: string;
  name_halaqah?: string | null;
  absensi_status?: string | null;
  sudah_setor?: boolean;
  setoran_hari_ini?: WorkspaceSetoranSnapshot | null;
  setoran_terakhir?: WorkspaceSetoranSnapshot | null;
  target_progress?: WorkspaceTargetProgress | null;
  primary_wali?: WorkspacePrimaryWali | null;
  days_since_last_setoran?: number | null;
  last_taqwim?: number | null;
}

interface KabarWaliSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  target: KabarWaliTarget | null;
  jenisKonten?: JenisKontenSetoran;
}

const TEMPLATE_OPTIONS: Array<{
  key: KabarWaliTemplateType;
  label: string;
}> = [
  { key: "APRESIASI", label: "Apresiasi Lancar" },
  { key: "EVALUASI", label: "Evaluasi & Murajaah" },
  { key: "KEHADIRAN", label: "Konfirmasi Kehadiran" },
  { key: "PEKANAN", label: "Ringkasan Pekanan" },
];

const pickDefaultTemplate = (target: KabarWaliTarget | null): KabarWaliTemplateType => {
  if (!target) return "PEKANAN";
  if (
    target.absensi_status === "ALFA" ||
    (typeof target.days_since_last_setoran === "number" &&
      target.days_since_last_setoran >= 3)
  ) {
    return "KEHADIRAN";
  }
  const activeTaqwim =
    target.setoran_hari_ini?.taqwim ??
    target.last_taqwim ??
    target.setoran_terakhir?.taqwim;
  if (typeof activeTaqwim === "number" && activeTaqwim > 0) {
    return "EVALUASI";
  }
  if (target.sudah_setor) {
    return "APRESIASI";
  }
  return "PEKANAN";
};

export function KabarWaliSheet({
  open,
  onOpenChange,
  target,
  jenisKonten = "QURAN",
}: KabarWaliSheetProps) {
  const queryClient = useQueryClient();
  const [templateType, setTemplateType] = useState<KabarWaliTemplateType>("APRESIASI");
  const [message, setMessage] = useState("");
  const [sendingMode, setSendingMode] = useState<KabarWaliDeliveryMode | null>(null);

  const activeSetoran = target?.setoran_hari_ini ?? target?.setoran_terakhir ?? null;
  const materiSummary = useMemo(() => {
    if (!activeSetoran) return null;
    return formatSetoranMateri({
      ...activeSetoran,
      kategori: { jenis_konten: jenisKonten },
    });
  }, [activeSetoran, jenisKonten]);

  const targetText = useMemo(() => {
    const tp = target?.target_progress;
    if (!tp) return null;
    return tp.capaian !== null
      ? `${tp.nama_target} (${tp.capaian}/${tp.nilai_target} ${tp.satuan.toLowerCase()})`
      : `${tp.nama_target} (${tp.nilai_target} ${tp.satuan.toLowerCase()})`;
  }, [target?.target_progress]);

  const buildTemplateText = (tpl: KabarWaliTemplateType, t: KabarWaliTarget) =>
    buildKabarWaliMessage({
      templateType: tpl,
      namaWali: t.primary_wali?.nama_wali ?? null,
      namaSantri: t.nama_santri,
      namaHalaqah: t.name_halaqah ?? null,
      materiSummary,
      taqwim: t.setoran_hari_ini?.taqwim ?? t.last_taqwim ?? t.setoran_terakhir?.taqwim ?? null,
      keterangan: activeSetoran?.keterangan ?? null,
      absensiStatus: t.absensi_status ?? null,
      targetText,
      daysSinceLast: t.days_since_last_setoran ?? null,
    });

  useEffect(() => {
    if (open && target) {
      const defaultTpl = pickDefaultTemplate(target);
      setTemplateType(defaultTpl);
      setMessage(buildTemplateText(defaultTpl, target));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, target?.id_santri]);

  const handleSelectTemplate = (tpl: KabarWaliTemplateType) => {
    setTemplateType(tpl);
    if (target) {
      setMessage(buildTemplateText(tpl, target));
    }
  };

  const historyQuery = useQuery({
    queryKey: ["kabar-wali-history", target?.id_santri ?? null],
    queryFn: async () => {
      if (!target) return [];
      const res = await setoranService.getKabarWaliHistory(target.id_santri, 10);
      return res.data ?? [];
    },
    enabled: open && Boolean(target?.id_santri),
  });

  const wali = target?.primary_wali ?? null;
  const hasPhone = Boolean(wali?.no_telepon && wali.no_telepon.replace(/\D/g, "").length >= 8);
  const canGateway = hasPhone && Boolean(wali?.wa_opt_in);
  const trimmedMsg = message.trim();

  const handleSend = async (mode: KabarWaliDeliveryMode) => {
    if (!target) return;
    if (trimmedMsg.length < 10) {
      toast.error("Pesan minimal 10 karakter");
      return;
    }

    setSendingMode(mode);
    try {
      const judulMap: Record<KabarWaliTemplateType, string> = {
        APRESIASI: `Apresiasi Setoran - ${target.nama_santri}`,
        EVALUASI: `Evaluasi Hafalan - ${target.nama_santri}`,
        KEHADIRAN: `Konfirmasi Kehadiran - ${target.nama_santri}`,
        PEKANAN: `Ringkasan Pekanan - ${target.nama_santri}`,
        KUSTOM: `Kabar Halaqah - ${target.nama_santri}`,
      };

      if (mode === "copy") {
        await navigator.clipboard.writeText(trimmedMsg);
      }

      if (mode === "wa_link") {
        const directUrl = buildWhatsAppShareUrl(wali?.no_telepon, trimmedMsg);
        if (directUrl) {
          window.open(directUrl, "_blank", "noopener,noreferrer");
        }
      }

      await setoranService.sendKabarWali({
        id_santri: target.id_santri,
        id_wali: wali?.id_wali,
        judul: judulMap[templateType],
        pesan: trimmedMsg,
        template_type: templateType,
        delivery_mode: mode,
      });

      if (mode === "gateway") {
        toast.success("Kabar wali berhasil dikirim via WhatsApp Gateway");
      } else if (mode === "wa_link") {
        toast.success("Membuka WhatsApp & mencatat riwayat komunikasi");
      } else {
        toast.success("Pesan disalin & riwayat komunikasi tercatat");
      }

      queryClient.invalidateQueries({
        queryKey: ["kabar-wali-history", target.id_santri],
      });
    } catch (err) {
      toast.error(getErrorMessage(err, "Gagal memproses kabar wali"));
    } finally {
      setSendingMode(null);
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full sm:max-w-lg p-0 flex flex-col">
        <SheetHeader className="px-5 pt-5 pb-3 border-b border-border">
          <SheetTitle className="flex items-center gap-2 text-base">
            <MessageCircle className="h-4 w-4 text-primary" />
            Kabar Wali Santri
          </SheetTitle>
          <SheetDescription className="text-xs">
            {target
              ? `Kirim kabar perkembangan atau konfirmasi untuk ${target.nama_santri}.`
              : "Pilih santri untuk mengirim kabar kepada wali."}
          </SheetDescription>
        </SheetHeader>

        <ScrollArea className="flex-1">
          <div className="p-5 space-y-4">
            {/* Wali Info */}
            <div className="rounded-lg border border-border bg-muted/20 p-3 flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5 min-w-0">
                <User className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
                <div className="min-w-0">
                  {wali ? (
                    <>
                      <div className="text-xs font-semibold text-foreground truncate">
                        {wali.nama_wali}{" "}
                        <span className="text-muted-foreground font-normal">
                          ({wali.hubungan})
                        </span>
                      </div>
                      <div className="text-[11px] text-muted-foreground flex items-center gap-1 mt-0.5">
                        <Phone className="h-3 w-3" />
                        {wali.no_telepon || "Nomor telepon belum diisi"}
                      </div>
                    </>
                  ) : (
                    <div className="text-xs text-muted-foreground">
                      Kontak wali utama belum terdaftar. Anda tetap dapat menyalin pesan untuk dikirim manual.
                    </div>
                  )}
                </div>
              </div>
              {wali ? (
                <Badge
                  variant="outline"
                  className={cn(
                    "text-[10px] shrink-0",
                    wali.wa_opt_in
                      ? "bg-primary/10 text-primary border-primary/20"
                      : "bg-muted text-muted-foreground border-border"
                  )}
                >
                  {wali.wa_opt_in ? "WA Opt-In" : "Manual WA"}
                </Badge>
              ) : null}
            </div>

            {/* Template Selector */}
            <div className="space-y-1.5">
              <div className="text-[11px] font-medium text-muted-foreground">
                Pilih Template Pesan
              </div>
              <div className="flex flex-wrap gap-1.5">
                {TEMPLATE_OPTIONS.map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => handleSelectTemplate(opt.key)}
                    className={cn(
                      "rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      templateType === opt.key
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-background border-border text-foreground hover:bg-muted"
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Editable Message */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-medium text-muted-foreground">Isi Pesan</span>
                <span className="text-muted-foreground tabular-nums">
                  {message.length}/1500
                </span>
              </div>
              <Textarea
                rows={7}
                value={message}
                onChange={(e) => setMessage(e.target.value.slice(0, 1500))}
                placeholder="Tulis kabar singkat untuk wali santri..."
                className="text-xs leading-relaxed"
              />
            </div>

            {/* Delivery Actions */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <Button
                type="button"
                size="sm"
                className="h-9 text-xs font-semibold gap-1.5"
                disabled={!canGateway || sendingMode !== null || trimmedMsg.length < 10}
                onClick={() => handleSend("gateway")}
                title={
                  !wali?.wa_opt_in
                    ? "Wali belum opt-in WA otomatis"
                    : "Kirim otomatis via WhatsApp Gateway"
                }
              >
                {sendingMode === "gateway" ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Send className="h-3.5 w-3.5" />
                )}
                WA Gateway
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-9 text-xs font-semibold gap-1.5"
                disabled={!hasPhone || sendingMode !== null || trimmedMsg.length < 10}
                onClick={() => handleSend("wa_link")}
              >
                {sendingMode === "wa_link" ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <ExternalLink className="h-3.5 w-3.5" />
                )}
                Buka WA
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                className="h-9 text-xs font-semibold gap-1.5"
                disabled={sendingMode !== null || trimmedMsg.length < 10}
                onClick={() => handleSend("copy")}
              >
                {sendingMode === "copy" ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                Salin
              </Button>
            </div>

            {!canGateway && hasPhone ? (
              <p className="text-[11px] text-muted-foreground">
                Wali belum memberikan persetujuan WA otomatis (opt-in), gunakan tombol{" "}
                <span className="font-medium text-foreground">Buka WA</span> atau{" "}
                <span className="font-medium text-foreground">Salin</span>.
              </p>
            ) : null}

            {/* Communication History */}
            <div className="pt-3 border-t border-border space-y-2.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                <History className="h-3.5 w-3.5 text-muted-foreground" />
                Riwayat Kabar Terakhir
              </div>
              {historyQuery.isLoading ? (
                <div className="text-xs text-muted-foreground py-3">
                  Memuat riwayat komunikasi...
                </div>
              ) : (historyQuery.data ?? []).length === 0 ? (
                <div className="text-xs text-muted-foreground py-3 rounded-lg border border-dashed border-border text-center">
                  Belum ada catatan kabar wali untuk santri ini.
                </div>
              ) : (
                <div className="space-y-2">
                  {(historyQuery.data ?? []).map((item) => (
                    <div
                      key={item.id_notifikasi}
                      className="rounded-lg border border-border bg-card p-3 space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2 text-[10px]">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <CheckCircle2 className="h-3 w-3 text-primary shrink-0" />
                          <span className="font-semibold text-foreground truncate">
                            {item.template_type}
                          </span>
                          <Badge variant="outline" className="text-[9px] px-1.5 py-0 h-4">
                            {item.delivery_mode === "gateway"
                              ? "Gateway"
                              : item.delivery_mode === "wa_link"
                                ? "Buka WA"
                                : "Salin"}
                          </Badge>
                        </div>
                        <span className="text-muted-foreground shrink-0 tabular-nums">
                          {new Intl.DateTimeFormat("id-ID", {
                            day: "2-digit",
                            month: "short",
                            hour: "2-digit",
                            minute: "2-digit",
                          }).format(new Date(item.sent_at ?? item.created_at))}
                        </span>
                      </div>
                      <p className="text-[11px] text-muted-foreground line-clamp-2 whitespace-pre-line">
                        {item.pesan}
                      </p>
                      {item.sender_name ? (
                        <div className="text-[10px] text-muted-foreground/80">
                          Oleh {item.sender_name}
                          {item.nama_wali ? ` · ke ${item.nama_wali}` : ""}
                        </div>
                      ) : null}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </ScrollArea>
      </SheetContent>
    </Sheet>
  );
}
