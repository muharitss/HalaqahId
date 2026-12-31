import { useEffect, useState } from "react";
import { Clock, Loader2, Send, ShieldAlert } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { cn } from "@/lib/utils";
import { waCenterService } from "../api/waCenterService";
import type { WaBroadcastPreviewResult, WaSegmentType } from "../types";

interface BroadcastTabProps {
  halaqahOptions: Array<{ id_halaqah: number; name_halaqah: string }>;
  onCreateBroadcast: (payload: {
    judul?: string;
    segment_type: WaSegmentType;
    halaqah_ids?: number[];
    pesan_template: string;
  }) => Promise<unknown>;
  isSubmitting: boolean;
}

const SEGMENTS: Array<{ value: WaSegmentType; title: string; desc: string }> = [
  {
    value: "ALL_OPT_IN",
    title: "Semua Wali Opt-In",
    desc: "Seluruh santri aktif yang mengizinkan pesan WA otomatis",
  },
  {
    value: "PER_HALAQAH",
    title: "Per Halaqah",
    desc: "Pilih satu atau beberapa halaqah tertentu",
  },
  {
    value: "BELOW_TARGET",
    title: "Belum Capai Target Pekanan",
    desc: "Dihitung otomatis dari capaian murajaah pekan aktif",
  },
];

export function BroadcastTab({
  halaqahOptions,
  onCreateBroadcast,
  isSubmitting,
}: BroadcastTabProps) {
  const [segmentType, setSegmentType] = useState<WaSegmentType>("PER_HALAQAH");
  const [selectedHalaqahIds, setSelectedHalaqahIds] = useState<number[]>(
    halaqahOptions[0] ? [halaqahOptions[0].id_halaqah] : []
  );
  const [judul, setJudul] = useState("");
  const [message, setMessage] = useState(
    "Assalamu'alaikum Bapak/Ibu *{nama_wali}*,\n\nMengingatkan jadwal tasmi pekanan dilaksanakan hari Jumat pukul 16:00 WIB. Mohon mendampingi murajaah ananda *{nama_santri}* di rumah. Jazakumullahu khairan."
  );
  const [preview, setPreview] = useState<WaBroadcastPreviewResult | null>(null);
  const [isLoadingPreview, setIsLoadingPreview] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  useEffect(() => {
    if (segmentType === "PER_HALAQAH" && selectedHalaqahIds.length === 0) {
      setPreview(null);
      return;
    }
    let cancelled = false;
    setIsLoadingPreview(true);
    waCenterService
      .previewBroadcast({
        segment_type: segmentType,
        halaqah_ids: segmentType === "PER_HALAQAH" ? selectedHalaqahIds : undefined,
      })
      .then((res) => {
        if (!cancelled) setPreview(res);
      })
      .catch(() => {
        if (!cancelled) setPreview(null);
      })
      .finally(() => {
        if (!cancelled) setIsLoadingPreview(false);
      });
    return () => {
      cancelled = true;
    };
  }, [segmentType, selectedHalaqahIds]);

  const toggleHalaqah = (id: number) => {
    setSelectedHalaqahIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const canSubmit =
    message.trim().length >= 10 &&
    message.length <= 1500 &&
    (segmentType !== "PER_HALAQAH" || selectedHalaqahIds.length > 0) &&
    (preview?.ready_opt_in ?? 0) > 0;

  const handleConfirm = async () => {
    setConfirmOpen(false);
    await onCreateBroadcast({
      judul: judul.trim() || undefined,
      segment_type: segmentType,
      halaqah_ids: segmentType === "PER_HALAQAH" ? selectedHalaqahIds : undefined,
      pesan_template: message.trim(),
    });
  };

  return (
    <Card className="border-border shadow-xs">
      <CardContent className="p-5 space-y-5">
        <div>
          <h3 className="text-base font-semibold text-foreground">Broadcast Tersegmen</h3>
          <p className="text-xs text-muted-foreground">
            Kirim pengumuman terarah dengan pemisahan otomatis penerima opt-in dan estimasi jeda anti-blokir.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[400px_minmax(0,1fr)] gap-6 items-start">
          {/* Left: Segment Selection */}
          <div className="space-y-3">
            <div className="text-xs font-medium text-muted-foreground">
              1. Pilih Segmen Penerima
            </div>
            <div className="space-y-2">
              {SEGMENTS.map((seg) => {
                const selected = segmentType === seg.value;
                return (
                  <Button
                    key={seg.value}
                    type="button"
                    variant="ghost"
                    onClick={() => setSegmentType(seg.value)}
                    className={cn(
                      "w-full h-auto flex-col items-start gap-1 p-3.5 rounded-lg border text-left justify-start",
                      selected
                        ? "bg-[#e2f6d4] border-[#336400]/40 text-[#336400] hover:bg-[#d8f0c8] hover:text-[#336400]"
                        : "bg-muted/20 border-border text-foreground hover:bg-muted/50"
                    )}
                  >
                    <div className="flex items-center justify-between w-full gap-2">
                      <span className="text-sm font-semibold">{seg.title}</span>
                      {selected && preview ? (
                        <Badge className="bg-card text-[#336400] border border-[#cceab8] hover:bg-card text-xs tabular-nums">
                          {preview.ready_opt_in} siap
                        </Badge>
                      ) : null}
                    </div>
                    <span
                      className={cn(
                        "text-xs font-normal whitespace-normal",
                        selected ? "text-[#336400]/80" : "text-muted-foreground"
                      )}
                    >
                      {seg.desc}
                    </span>
                  </Button>
                );
              })}
            </div>

            {segmentType === "PER_HALAQAH" ? (
              <div className="rounded-lg border border-border bg-muted/20 p-3 space-y-2">
                <div className="text-xs font-medium text-muted-foreground">Pilih Halaqah</div>
                {halaqahOptions.length === 0 ? (
                  <p className="text-xs text-muted-foreground">Belum ada halaqah aktif.</p>
                ) : (
                  <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                    {halaqahOptions.map((h) => {
                      const checked = selectedHalaqahIds.includes(h.id_halaqah);
                      return (
                        <label
                          key={h.id_halaqah}
                          className="flex items-center gap-2.5 text-sm text-foreground cursor-pointer"
                        >
                          <Checkbox
                            checked={checked}
                            onCheckedChange={() => toggleHalaqah(h.id_halaqah)}
                          />
                          <span>{h.name_halaqah}</span>
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>
            ) : null}
          </div>

          {/* Right: Composer & Guard Estimate */}
          <div className="space-y-3">
            <div className="text-xs font-medium text-muted-foreground">
              2. Tulis Pesan Pengumuman
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="bc-judul" className="text-xs">
                Judul Internal Broadcast (opsional)
              </Label>
              <Input
                id="bc-judul"
                placeholder="Contoh: Pengingat Tasmi Pekanan"
                value={judul}
                onChange={(e) => setJudul(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Textarea
                rows={7}
                value={message}
                onChange={(e) => setMessage(e.target.value.slice(0, 1500))}
                placeholder="Tulis pengumuman santun untuk wali santri..."
                className="text-sm leading-relaxed bg-muted/20"
              />
              <div className="flex items-center justify-between text-xs text-muted-foreground tabular-nums">
                <span>Token tersedia: {"{nama_wali}"}, {"{nama_santri}"}, {"{halaqah}"}</span>
                <span>{message.length} / 1500</span>
              </div>
            </div>

            <div className="rounded-lg border border-border bg-muted/40 px-3.5 py-2.5 flex items-start gap-2.5 text-xs">
              {isLoadingPreview ? (
                <Loader2 className="h-4 w-4 animate-spin text-muted-foreground shrink-0 mt-0.5" />
              ) : preview?.quiet_hours_active || preview?.gateway_paused ? (
                <ShieldAlert className="h-4 w-4 text-[#92400e] shrink-0 mt-0.5" />
              ) : (
                <Clock className="h-4 w-4 text-[#336400] dark:text-[#7ccf00] shrink-0 mt-0.5" />
              )}
              <div className="space-y-0.5">
                {preview ? (
                  <>
                    <div className="font-medium text-foreground tabular-nums">
                      {preview.ready_opt_in} siap dikirim · {preview.total_skipped} dilewati (belum opt-in / nomor belum valid) · estimasi {preview.estimated_label} (jeda {preview.throttle_min_sec}–{preview.throttle_max_sec} dtk)
                    </div>
                    {preview.gateway_paused ? (
                      <div className="text-[#92400e]">
                        Gateway sedang dijeda atau terputus; pesan akan disimpan aman berstatus Dijeda.
                      </div>
                    ) : preview.quiet_hours_active ? (
                      <div className="text-[#92400e]">
                        Saat ini Jam Tenang ({preview.timezone_label}); pengiriman otomatis dijadwalkan pukul 06:05.
                      </div>
                    ) : null}
                  </>
                ) : (
                  <span className="text-muted-foreground">
                    Pilih segmen untuk menghitung penerima opt-in dan estimasi durasi kirim.
                  </span>
                )}
              </div>
            </div>

            <div className="flex justify-end pt-1">
              <Button
                type="button"
                disabled={!canSubmit || isSubmitting}
                onClick={() => setConfirmOpen(true)}
                className="h-10 gap-2"
              >
                {isSubmitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                Masukkan ke Antrean Kirim
              </Button>
            </div>
          </div>
        </div>

        <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Konfirmasi Pengiriman Broadcast</AlertDialogTitle>
              <AlertDialogDescription>
                {preview
                  ? `Sebanyak ${preview.ready_opt_in} pesan akan diproses ke antrean (${preview.total_skipped} kontak dilewati). Estimasi durasi ${preview.estimated_label} mengikuti pengaman anti-blokir.`
                  : "Lanjutkan memasukkan broadcast ini ke antrean?"}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Batal</AlertDialogCancel>
              <AlertDialogAction onClick={() => void handleConfirm()}>
                Ya, Masukkan ke Antrean
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </CardContent>
    </Card>
  );
}
