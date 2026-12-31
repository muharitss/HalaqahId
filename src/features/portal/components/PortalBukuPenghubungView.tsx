import { useState } from "react";
import { CalendarDays, CheckCircle2, Loader2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import type {
  KelancaranSimakan,
  PortalBukuPenghubungResponse,
} from "@/features/buku-penghubung/types";
import { SevenDayMutabaahStrip } from "@/features/buku-penghubung/components/SevenDayMutabaahStrip";
import { TagAdabChip } from "@/features/buku-penghubung/components/TagAdabChip";
import {
  formatShortWeekRange,
  KELANCARAN_OPTIONS,
} from "@/features/buku-penghubung/utils/bukuPenghubungUtils";

interface PortalBukuPenghubungViewProps {
  data: PortalBukuPenghubungResponse | undefined;
  isLoading: boolean;
  isSubmitting: boolean;
  onSelectChild: (idSantri: number) => void;
  onSubmitCheckin: (payload: {
    id_santri: number;
    kelancaran: KelancaranSimakan;
    catatan_wali?: string | null;
  }) => Promise<unknown>;
  onNavigateTab?: (tab: string) => void;
}

export function PortalBukuPenghubungView({
  data,
  isLoading,
  isSubmitting,
  onSelectChild,
  onSubmitCheckin,
  onNavigateTab,
}: PortalBukuPenghubungViewProps) {
  const [sheetOpen, setSheetOpen] = useState(false);
  const [kelancaran, setKelancaran] = useState<KelancaranSimakan>("LANCAR");
  const [catatanWali, setCatatanWali] = useState("");

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-12 w-full rounded-xl" />
        <Skeleton className="h-48 w-full rounded-xl" />
        <Skeleton className="h-32 w-full rounded-xl" />
      </div>
    );
  }

  if (!data) {
    return (
      <Card className="p-8 text-center text-sm text-muted-foreground">
        Gagal memuat Buku Penghubung. Silakan muat ulang halaman.
      </Card>
    );
  }

  const openConfirmSheet = () => {
    setKelancaran(data.today_checkin?.kelancaran ?? "LANCAR");
    setCatatanWali(data.today_checkin?.catatan_wali ?? "");
    setSheetOpen(true);
  };

  const handleSave = async () => {
    await onSubmitCheckin({
      id_santri: data.active_child.id_santri,
      kelancaran,
      catatan_wali: catatanWali.trim() || null,
    });
    setSheetOpen(false);
  };

  const todayCheckin = data.today_checkin;

  return (
    <div className="space-y-4">
      {/* Child Switcher (shown when wali has >1 child) */}
      {data.linked_children.length > 1 ? (
        <div className="space-y-1">
          <div className="text-xs font-medium text-muted-foreground">Pilih Anak</div>
          <Select
            value={String(data.active_child.id_santri)}
            onValueChange={(v) => onSelectChild(Number(v))}
          >
            <SelectTrigger className="h-11 bg-card text-sm font-medium">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {data.linked_children.map((child) => (
                <SelectItem key={child.id_santri} value={String(child.id_santri)}>
                  {child.nama_santri} · {child.name_halaqah}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      ) : null}

      {/* Warm Greeting */}
      <div className="space-y-0.5">
        <h2 className="text-base font-semibold text-foreground">
          Assalamu&apos;alaikum, {data.wali_name}
        </h2>
        <p className="text-xs text-muted-foreground">
          Pekan murajaah {formatShortWeekRange(data.week.start, data.week.end)} ·{" "}
          {data.active_child.name_halaqah}
        </p>
      </div>

      {/* Main Card: Mutabaah Check Card or Empty State Santri Baru */}
      {!data.assignment && data.teacher_notes.length === 0 && !todayCheckin ? (
        <div className="space-y-4">
          <Card className="border-border shadow-xs">
            <CardContent className="p-6 flex flex-col items-center text-center space-y-3">
              <div className="h-12 w-12 rounded-full bg-[#e2f6d4] text-[#336400] flex items-center justify-center">
                <CalendarDays className="h-6 w-6" />
              </div>
              <h3 className="text-base font-semibold text-foreground">
                Belum ada tugas murajaah pekan ini
              </h3>
              <p className="text-sm text-muted-foreground max-w-sm leading-relaxed">
                Insya Allah jadwal dan target murajaah pertama akan diperbarui oleh ustadz/ustadzah setelah sesi halaqah perdana.
              </p>
              {onNavigateTab ? (
                <Button
                  type="button"
                  variant="outline"
                  className="h-11"
                  onClick={() => onNavigateTab("absensi")}
                >
                  Lihat Jadwal Halaqah
                </Button>
              ) : null}
            </CardContent>
          </Card>

          <Card className="border-border shadow-xs">
            <CardContent className="p-4 space-y-1.5 text-sm">
              <div className="font-semibold text-foreground">Informasi Sesi Halaqah</div>
              <div className="text-xs text-muted-foreground">
                Halaqah: <span className="text-foreground font-medium">{data.active_child.name_halaqah}</span>
              </div>
              {data.active_child.muhafiz_name ? (
                <div className="text-xs text-muted-foreground">
                  Pembimbing: <span className="text-foreground font-medium">{data.active_child.muhafiz_name}</span>
                </div>
              ) : null}
              {data.active_child.jadwal_ringkas ? (
                <div className="text-xs text-muted-foreground">
                  Jadwal: <span className="text-foreground font-medium">{data.active_child.jadwal_ringkas}</span>
                </div>
              ) : null}
            </CardContent>
          </Card>
        </div>
      ) : (
        <Card className="border-border shadow-xs">
          <CardContent className="p-4 space-y-3.5">
            {todayCheckin ? (
              <Badge
                variant="outline"
                className="rounded-full bg-[#e2f6d4] text-[#336400] border-[#cceab8] text-xs gap-1.5 py-0.5 px-2.5"
              >
                <CheckCircle2 className="h-3.5 w-3.5 text-[#336400]" />
                <span>Tercatat Hari Ini · {todayCheckin.kelancaran_label}</span>
              </Badge>
            ) : (
              <div className="text-xs font-medium text-muted-foreground">
                PR Murajaah Pekan Ini
              </div>
            )}

            <div className="space-y-1">
              <h3 className="text-base font-semibold text-foreground">
                {data.assignment?.judul_materi || "Murajaah Harian di Rumah"}
              </h3>
              <p className="text-xs text-muted-foreground">
                {data.checked_days_count} dari {data.target_simak_pekan} hari pekan ini
                {todayCheckin
                  ? ` · Disimak pukul ${new Intl.DateTimeFormat("id-ID", {
                      hour: "2-digit",
                      minute: "2-digit",
                    }).format(new Date(todayCheckin.updated_at))} ${data.timezone_label}`
                  : data.assignment?.instruksi_singkat
                    ? ` · ${data.assignment.instruksi_singkat}`
                    : " · Dampingi ananda mengulang hafalan bersama keluarga"}
              </p>
            </div>

            <SevenDayMutabaahStrip days={data.strip_7d} compact />

            {todayCheckin ? (
              <Button
                type="button"
                variant="outline"
                className="w-full h-11 text-sm font-medium"
                onClick={openConfirmSheet}
              >
                Ubah Catatan Simakan
              </Button>
            ) : (
              <Button
                type="button"
                className="w-full h-11 text-sm font-semibold"
                onClick={openConfirmSheet}
              >
                Sudah Disimak di Rumah
              </Button>
            )}
          </CardContent>
        </Card>
      )}

      {/* Parent Saved Note Today (visually distinct from Ustadz notes) */}
      {todayCheckin?.catatan_wali ? (
        <Card className="bg-[#e2f6d4] border-[#cceab8] shadow-xs">
          <CardContent className="p-4 space-y-1.5">
            <div className="text-xs font-semibold text-[#336400]">
              Catatan Anda Hari Ini ·{" "}
              {new Intl.DateTimeFormat("id-ID", {
                hour: "2-digit",
                minute: "2-digit",
              }).format(new Date(todayCheckin.updated_at))}{" "}
              {data.timezone_label}
            </div>
            <p className="text-sm text-[#09090b] leading-relaxed">
              {todayCheckin.catatan_wali}
            </p>
          </CardContent>
        </Card>
      ) : null}

      {/* Chronological Ustadz Notes Timeline */}
      {data.teacher_notes.length > 0 ? (
        <div className="space-y-2.5 pt-1">
          <h3 className="text-sm font-semibold text-foreground">
            Catatan Adab &amp; Apresiasi Ustadz
          </h3>
          {data.teacher_notes.map((note) => (
            <Card key={note.id_note} className="border-border shadow-xs">
              <CardContent className="p-4 space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-foreground">{note.author_name}</span>
                  <span className="text-muted-foreground tabular-nums">
                    {new Intl.DateTimeFormat("id-ID", {
                      day: "numeric",
                      month: "short",
                    }).format(new Date(note.created_at))}
                  </span>
                </div>
                {note.quick_tags.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {note.quick_tags.map((tag) => (
                      <TagAdabChip
                        key={tag}
                        label={tag}
                        catalog={data.quick_tags_catalog}
                      />
                    ))}
                  </div>
                ) : null}
                {note.catatan ? (
                  <p className="text-sm text-muted-foreground leading-relaxed">{note.catatan}</p>
                ) : null}
              </CardContent>
            </Card>
          ))}
        </div>
      ) : null}

      {/* 1-Tap Bottom Sheet Confirmation */}
      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent
          side="bottom"
          className="rounded-t-3xl px-5 pt-4 pb-6 max-w-lg mx-auto"
        >
          <div className="w-10 h-1 rounded-full bg-muted mx-auto mb-3" aria-hidden />
          <SheetHeader className="text-left space-y-1">
            <SheetTitle className="text-lg font-semibold text-foreground">
              Konfirmasi Simakan di Rumah
            </SheetTitle>
            <SheetDescription className="text-sm text-muted-foreground">
              Pilih kelancaran murajaah ananda {data.active_child.nama_santri} hari ini
            </SheetDescription>
          </SheetHeader>

          <div className="space-y-4 mt-4">
            <div className="space-y-2.5">
              {KELANCARAN_OPTIONS.map((opt) => {
                const selected = kelancaran === opt.value;
                return (
                  <Button
                    key={opt.value}
                    type="button"
                    variant="ghost"
                    onClick={() => setKelancaran(opt.value)}
                    className={cn(
                      "w-full h-auto min-h-[64px] justify-between items-center p-4 rounded-xl border text-left",
                      selected
                        ? "bg-[#e2f6d4] border-[#336400]/50 text-[#336400] hover:bg-[#d8f0c8] hover:text-[#336400]"
                        : "bg-muted/20 border-border text-foreground hover:bg-muted/50"
                    )}
                  >
                    <div className="space-y-0.5">
                      <div className="text-base font-semibold">{opt.label}</div>
                      <div
                        className={cn(
                          "text-xs font-normal whitespace-normal",
                          selected ? "text-[#336400]/85" : "text-muted-foreground"
                        )}
                      >
                        {opt.desc}
                      </div>
                    </div>
                    <span
                      className={cn(
                        "h-4 w-4 rounded-full border shrink-0 ml-3",
                        selected
                          ? "bg-[#5ea500] border-[#336400]"
                          : "bg-background border-muted-foreground/50"
                      )}
                      aria-hidden
                    />
                  </Button>
                );
              })}
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Catatan untuk Ustadz (Opsional)</span>
                <span className="tabular-nums">{catatanWali.length}/280</span>
              </div>
              <Textarea
                rows={3}
                value={catatanWali}
                onChange={(e) => setCatatanWali(e.target.value.slice(0, 280))}
                placeholder="Contoh: Ananda agak mengantuk malam ini, baru sampai ayat 32"
                className="text-sm bg-muted/20"
              />
            </div>

            <Button
              type="button"
              className="w-full h-12 text-sm font-semibold"
              disabled={isSubmitting}
              onClick={() => void handleSave()}
            >
              {isSubmitting ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : null}
              Simpan Simakan Hari Ini
            </Button>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
