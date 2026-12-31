import { useEffect, useState } from "react";
import { Calendar, CheckCircle2, ExternalLink, FileText, MessageSquareWarning } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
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
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import { PpdbStatusBadge } from "./PpdbStatusBadge";
import {
  useRequestRevisionMutation,
  useVerifyApplicantMutation,
} from "../hooks/usePpdbQueries";
import type { BerkasKey, PpdbApplicant, PpdbTestSession } from "../types/ppdb.types";

const QUICK_REASONS = [
  "Foto KK buram di bagian nama anak",
  "Akta kelahiran terpotong",
  "Nama calon santri tidak sesuai KK",
  "Pas foto kurang jelas",
];

const DOC_META: Array<{ key: BerkasKey; label: string }> = [
  { key: "kk", label: "Kartu Keluarga (KK)" },
  { key: "akta", label: "Akta Kelahiran" },
  { key: "foto", label: "Pas Foto 3x4" },
  { key: "bukti_transfer", label: "Bukti Transfer" },
];

export function VerificationDrawer({
  applicant,
  sessions,
  open,
  onOpenChange,
}: {
  applicant: PpdbApplicant | null;
  sessions: PpdbTestSession[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [selectedSessionId, setSelectedSessionId] = useState<string>("NONE");
  const [revisionFields, setRevisionFields] = useState<BerkasKey[]>([]);
  const [revisionNote, setRevisionNote] = useState("");
  const [lastWaLink, setLastWaLink] = useState<string | null>(null);

  const verifyMut = useVerifyApplicantMutation();
  const revisionMut = useRequestRevisionMutation();

  useEffect(() => {
    if (applicant) {
      setSelectedSessionId(applicant.id_sesi_tes ? String(applicant.id_sesi_tes) : "NONE");
      setRevisionFields(applicant.revisi_berkas_fields || []);
      setRevisionNote(applicant.catatan_revisi || "");
      setLastWaLink(null);
    }
  }, [applicant]);

  if (!applicant) return null;

  const canVerify =
    applicant.status === "BARU_MASUK" ||
    applicant.status === "PERLU_REVISI_BERKAS" ||
    applicant.status === "BERKAS_TERVERIFIKASI" ||
    applicant.status === "TERJADWAL_TES";

  const canRequestRevision =
    applicant.status === "BARU_MASUK" || applicant.status === "BERKAS_TERVERIFIKASI";

  const toggleField = (key: BerkasKey) => {
    setRevisionFields((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const handleVerify = async () => {
    const res = await verifyMut.mutateAsync({
      id: applicant.id_pendaftar,
      id_sesi_tes: selectedSessionId !== "NONE" ? Number(selectedSessionId) : null,
    });
    if (res.wa_link) setLastWaLink(res.wa_link);
    else onOpenChange(false);
  };

  const handleRevision = async () => {
    const res = await revisionMut.mutateAsync({
      id: applicant.id_pendaftar,
      revisi_berkas_fields: revisionFields,
      catatan_revisi: revisionNote.trim(),
    });
    if (res.wa_link) setLastWaLink(res.wa_link);
    else onOpenChange(false);
  };

  const berkasObj = applicant.berkas_json || {};

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-[540px] flex flex-col p-0 gap-0">
        <SheetHeader className="px-6 py-5 border-b border-border bg-muted/30">
          <div className="flex items-start justify-between gap-3 pr-6">
            <div className="min-w-0">
              <SheetTitle className="text-lg font-semibold truncate">
                {applicant.nama_lengkap}
              </SheetTitle>
              <SheetDescription className="text-xs mt-0.5">
                {applicant.no_registrasi} · {applicant.jenis_kelamin === "LAKI_LAKI" ? "Putra" : "Putri"} ·{" "}
                {applicant.kuota_program.program.nama_program}
              </SheetDescription>
            </div>
            <PpdbStatusBadge status={applicant.status} />
          </div>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {/* Kontak Wali */}
          <div className="rounded-lg border border-border bg-muted/30 p-3.5 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs text-muted-foreground">Wali & WhatsApp</p>
              <p className="text-sm font-medium text-foreground truncate">
                {applicant.nama_wali} ({applicant.hubungan_wali}) · {applicant.no_wa_wali}
              </p>
            </div>
            <Badge variant="secondary" className="shrink-0 bg-[#e2f6d4] text-[#336400] dark:bg-primary/20 dark:text-primary">
              WA Aktif
            </Badge>
          </div>

          {/* Pemeriksaan Berkas */}
          <div className="space-y-2.5">
            <h4 className="text-sm font-semibold text-foreground flex items-center gap-2">
              <FileText className="h-4 w-4 text-muted-foreground" />
              Pemeriksaan Berkas Pendaftaran
            </h4>
            <div className="space-y-2">
              {DOC_META.map(({ key, label }) => {
                const item = berkasObj[key];
                const markedRev = revisionFields.includes(key);
                return (
                  <div
                    key={key}
                    className={cn(
                      "rounded-lg border p-3 flex items-center justify-between gap-3",
                      markedRev
                        ? "border-destructive/50 bg-destructive/5"
                        : item
                          ? "border-[#5ea500]/60 bg-card"
                          : "border-border bg-muted/20"
                    )}
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-foreground">{label}</p>
                      <p className="text-xs text-muted-foreground truncate">
                        {item ? item.nama_file : "Belum diunggah"}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {item && (
                        <Button asChild variant="outline" size="sm" className="h-7 text-xs px-2.5">
                          <a href={item.url} target="_blank" rel="noopener noreferrer">
                            <ExternalLink className="h-3 w-3 mr-1" />
                            Lihat
                          </a>
                        </Button>
                      )}
                      {canRequestRevision && (
                        <Button
                          type="button"
                          variant={markedRev ? "destructive" : "ghost"}
                          size="sm"
                          className="h-7 text-xs px-2.5"
                          onClick={() => toggleField(key)}
                        >
                          {markedRev ? "Revisi Dipilih" : "Tandai Revisi"}
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <Separator />

          {/* Penjadwalan Sesi Tes */}
          {canVerify && (
            <div className="space-y-2.5">
              <Label className="text-sm font-semibold text-foreground flex items-center gap-2">
                <Calendar className="h-4 w-4 text-muted-foreground" />
                Jadwalkan Sesi Tes Penempatan
              </Label>
              <Select value={selectedSessionId} onValueChange={setSelectedSessionId}>
                <SelectTrigger>
                  <SelectValue placeholder="Pilih sesi tes penempatan" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="NONE">Verifikasi berkas saja (jadwalkan nanti)</SelectItem>
                  {sessions.map((s) => (
                    <SelectItem
                      key={s.id_sesi_tes}
                      value={String(s.id_sesi_tes)}
                      disabled={s.sisa_slot <= 0 && applicant.id_sesi_tes !== s.id_sesi_tes}
                    >
                      {s.tanggal.slice(0, 10)} · {s.jam_mulai}-{s.jam_selesai} · {s.mode_label} ·{" "}
                      {s.penguji.name} (Sisa {s.sisa_slot})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {/* Minta Revisi Berkas */}
          {canRequestRevision && (
            <>
              <Separator />
              <div className="space-y-2.5">
                <Label className="text-sm font-semibold text-foreground flex items-center gap-2">
                  <MessageSquareWarning className="h-4 w-4 text-muted-foreground" />
                  Jika Berkas Kurang Jelas (Minta Revisi)
                </Label>
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_REASONS.map((reason) => (
                    <Button
                      key={reason}
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-7 rounded-full text-xs"
                      onClick={() => setRevisionNote(reason)}
                    >
                      {reason}
                    </Button>
                  ))}
                </div>
                <Textarea
                  rows={3}
                  placeholder="Tuliskan catatan revisi yang akan dikirim ke WhatsApp wali..."
                  value={revisionNote}
                  onChange={(e) => setRevisionNote(e.target.value)}
                />
              </div>
            </>
          )}

          {lastWaLink && (
            <div className="rounded-lg border border-[#a3d977] bg-[#e2f6d4]/60 p-3 flex items-center justify-between gap-3">
              <p className="text-xs text-[#336400] font-medium">
                Status diperbarui. Buka WhatsApp jika perlu kirim pesan manual.
              </p>
              <Button asChild size="sm" variant="outline" className="h-7 text-xs shrink-0">
                <a href={lastWaLink} target="_blank" rel="noopener noreferrer">
                  Buka wa.me
                </a>
              </Button>
            </div>
          )}
        </div>

        <SheetFooter className="px-6 py-4 border-t border-border bg-muted/30 flex flex-row justify-end gap-2">
          {canRequestRevision && (
            <Button
              type="button"
              variant="outline"
              disabled={
                revisionFields.length === 0 ||
                revisionNote.trim().length < 5 ||
                revisionMut.isPending
              }
              onClick={handleRevision}
            >
              {revisionMut.isPending ? "Mengirim..." : "Minta Revisi via WA"}
            </Button>
          )}
          {canVerify && (
            <Button
              type="button"
              disabled={verifyMut.isPending}
              onClick={handleVerify}
              className="gap-1.5"
            >
              <CheckCircle2 className="h-4 w-4" />
              {verifyMut.isPending
                ? "Menyimpan..."
                : selectedSessionId !== "NONE"
                  ? "Verifikasi & Jadwalkan Tes"
                  : "Verifikasi Berkas"}
            </Button>
          )}
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
