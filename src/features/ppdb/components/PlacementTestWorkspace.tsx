import { useEffect, useMemo, useState } from "react";
import { CheckCircle2, ClipboardList, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Term } from "@/components/ui/Term";
import { cn } from "@/lib/utils";
import { QuickRubricRow } from "./QuickRubricRow";
import { HalaqahRecommendationCard } from "./HalaqahRecommendationCard";
import { PpdbStatusBadge } from "./PpdbStatusBadge";
import {
  usePpdbExaminerQueue,
  useSubmitAssessmentMutation,
} from "../hooks/usePpdbQueries";
import { previewPpdbRecommendation } from "../api/ppdb.api";
import type {
  PpdbRecommendationResult,
  RekomendasiKeputusanPpdb,
  TingkatBacaanPpdb,
} from "../types/ppdb.types";

const READING_LEVELS: Array<{ value: TingkatBacaanPpdb; label: string }> = [
  { value: "PRA_IQRA", label: "Pra-Iqra" },
  { value: "IQRA_UMMI_TILAWATI", label: "Iqra / Ummi / Tilawati" },
  { value: "ALQURAN_TERBATA", label: "Al-Quran Terbata" },
  { value: "ALQURAN_LANCAR", label: "Al-Quran Lancar" },
];

export function PlacementTestWorkspace({ waveId }: { waveId?: number | null }) {
  const { data, isLoading } = usePpdbExaminerQueue(waveId);
  const submitMut = useSubmitAssessmentMutation();

  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [filterMode, setFilterMode] = useState<"ALL" | "PENDING">("ALL");

  const [tingkatBacaan, setTingkatBacaan] = useState<TingkatBacaanPpdb>("ALQURAN_LANCAR");
  const [skorMakhraj, setSkorMakhraj] = useState(3);
  const [skorTajwid, setSkorTajwid] = useState(3);
  const [skorKelancaran, setSkorKelancaran] = useState(3);
  const [hafalanJuz, setHafalanJuz] = useState("0");
  const [hafalanSurah, setHafalanSurah] = useState("");
  const [catatan, setCatatan] = useState("");
  const [keputusan, setKeputusan] = useState<RekomendasiKeputusanPpdb>("LULUS");

  const [recProgramId, setRecProgramId] = useState<number | null>(null);
  const [recLevelId, setRecLevelId] = useState<number | null>(null);
  const [recHalaqahId, setRecHalaqahId] = useState<number | null>(null);
  const [autoRec, setAutoRec] = useState<PpdbRecommendationResult | null>(null);

  const queue = useMemo(() => {
    const all = data?.queue || [];
    if (filterMode === "PENDING") {
      return all.filter((q) => q.status === "TERJADWAL_TES");
    }
    return all;
  }, [data?.queue, filterMode]);

  useEffect(() => {
    if (!selectedId && queue.length > 0) {
      setSelectedId(queue[0].id_pendaftar);
    }
  }, [queue, selectedId]);

  const active = useMemo(
    () => (data?.queue || []).find((q) => q.id_pendaftar === selectedId) || null,
    [data?.queue, selectedId]
  );

  useEffect(() => {
    if (!active) return;
    if (active.penilaian) {
      setTingkatBacaan(active.penilaian.tingkat_bacaan_awal);
      setSkorMakhraj(active.penilaian.skor_makhraj);
      setSkorTajwid(active.penilaian.skor_tajwid);
      setSkorKelancaran(active.penilaian.skor_kelancaran);
      setHafalanJuz(String(active.penilaian.hafalan_awal_juz ?? 0));
      setHafalanSurah(active.penilaian.hafalan_awal_surah || "");
      setCatatan(active.penilaian.catatan_penguji || "");
      setKeputusan(active.penilaian.rekomendasi_keputusan);
    } else {
      setTingkatBacaan("ALQURAN_LANCAR");
      setSkorMakhraj(3);
      setSkorTajwid(3);
      setSkorKelancaran(3);
      setHafalanJuz("0");
      setHafalanSurah("");
      setCatatan("");
      setKeputusan("LULUS");
    }
    setRecProgramId(active.rekomendasi_program_id ?? active.kuota_program.id_program);
    setRecLevelId(active.rekomendasi_level_id);
    setRecHalaqahId(active.rekomendasi_halaqah_id);
    setAutoRec(null);
  }, [active]);

  useEffect(() => {
    if (!active) return;
    const timer = setTimeout(async () => {
      try {
        const res = await previewPpdbRecommendation(active.id_pendaftar, {
          tingkat_bacaan_awal: tingkatBacaan,
          skor_makhraj: skorMakhraj,
          skor_tajwid: skorTajwid,
          skor_kelancaran: skorKelancaran,
          hafalan_awal_juz: Number(hafalanJuz) || 0,
          hafalan_awal_surah: hafalanSurah || null,
          catatan_penguji: catatan || null,
          rekomendasi_keputusan: keputusan,
        });
        setAutoRec(res);
        if (!active.penilaian) {
          setRecProgramId(res.rekomendasi_program_id);
          setRecLevelId(res.rekomendasi_level_id);
          setRecHalaqahId(res.rekomendasi_halaqah_id);
        }
      } catch {
        // non-blocking live preview
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [active, tingkatBacaan, skorMakhraj, skorTajwid, skorKelancaran, hafalanJuz]); // eslint-disable-line react-hooks/exhaustive-deps

  const selectedProgram = useMemo(
    () => (data?.programs || []).find((p) => p.id_program === recProgramId) || null,
    [data?.programs, recProgramId]
  );

  const halaqahOptions = autoRec?.halaqah_kandidat || data?.halaqahs || [];

  const handleSave = async () => {
    if (!active) return;
    await submitMut.mutateAsync({
      id: active.id_pendaftar,
      payload: {
        tingkat_bacaan_awal: tingkatBacaan,
        skor_makhraj: skorMakhraj,
        skor_tajwid: skorTajwid,
        skor_kelancaran: skorKelancaran,
        hafalan_awal_juz: Number(hafalanJuz) || 0,
        hafalan_awal_surah: hafalanSurah.trim() || null,
        catatan_penguji: catatan.trim() || null,
        rekomendasi_keputusan: keputusan,
        rekomendasi_program_id: recProgramId,
        rekomendasi_level_id: recLevelId,
        rekomendasi_halaqah_id: recHalaqahId,
      },
    });
    const nextPending = (data?.queue || []).find(
      (q) => q.id_pendaftar !== active.id_pendaftar && q.status === "TERJADWAL_TES"
    );
    if (nextPending) setSelectedId(nextPending.id_pendaftar);
  };

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <Skeleton className="h-96 lg:col-span-3 rounded-xl" />
        <Skeleton className="h-96 lg:col-span-5 rounded-xl" />
        <Skeleton className="h-96 lg:col-span-4 rounded-xl" />
      </div>
    );
  }

  const doneCount = (data?.queue || []).filter((q) => q.status !== "TERJADWAL_TES").length;
  const totalCount = (data?.queue || []).length;

  if (totalCount === 0) {
    return (
      <div className="rounded-xl border border-border bg-card p-10 text-center space-y-2">
        <ClipboardList className="h-8 w-8 text-muted-foreground mx-auto" />
        <h3 className="text-base font-semibold text-foreground">
          Belum Ada Peserta Tes Penempatan
        </h3>
        <p className="text-sm text-muted-foreground max-w-md mx-auto">
          Peserta akan muncul di sini setelah panitia memverifikasi berkas dan menjadwalkan sesi tes.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
      {/* Kolom Kiri: Antrean Peserta */}
      <div className="lg:col-span-3 rounded-xl border border-border bg-card p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-foreground flex items-center gap-1.5">
            <Users className="h-4 w-4 text-muted-foreground" />
            Antrean ({totalCount})
          </h3>
          <Badge variant="secondary" className="bg-[#e2f6d4] text-[#336400] dark:bg-primary/20 dark:text-primary">
            {doneCount}/{totalCount} selesai
          </Badge>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          <Button
            type="button"
            variant={filterMode === "ALL" ? "secondary" : "ghost"}
            size="sm"
            className="h-7 text-xs"
            onClick={() => setFilterMode("ALL")}
          >
            Semua
          </Button>
          <Button
            type="button"
            variant={filterMode === "PENDING" ? "secondary" : "ghost"}
            size="sm"
            className="h-7 text-xs"
            onClick={() => setFilterMode("PENDING")}
          >
            Menunggu
          </Button>
        </div>

        <div className="space-y-2 max-h-[540px] overflow-y-auto pr-0.5">
          {queue.map((item) => {
            const isActive = item.id_pendaftar === active?.id_pendaftar;
            return (
              <button
                key={item.id_pendaftar}
                type="button"
                onClick={() => setSelectedId(item.id_pendaftar)}
                className={cn(
                  "w-full text-left rounded-lg border p-3 space-y-1.5 transition-colors",
                  isActive
                    ? "border-[#5ea500] bg-[#e2f6d4]/50 dark:bg-primary/15 dark:border-primary"
                    : "border-border bg-muted/20 hover:bg-muted/50"
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="text-sm font-medium text-foreground leading-tight">
                    {item.nama_lengkap}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground">
                  {item.jenis_kelamin === "LAKI_LAKI" ? "Putra" : "Putri"} ·{" "}
                  {item.kuota_program.program.nama_program}
                </p>
                <PpdbStatusBadge status={item.status} />
              </button>
            );
          })}
        </div>
      </div>

      {/* Kolom Tengah: Rubrik Penilaian Cepat */}
      {active && (
        <div className="lg:col-span-5 rounded-xl border border-border bg-card p-5 space-y-5">
          <div className="flex items-start justify-between gap-3 pb-3 border-b border-border">
            <div>
              <h3 className="text-lg font-semibold text-foreground">{active.nama_lengkap}</h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                {active.no_registrasi} · Minat: {active.kuota_program.program.nama_program}
              </p>
            </div>
            <Badge
              variant="secondary"
              className="bg-[#e2f6d4] text-[#336400] dark:bg-primary/20 dark:text-primary"
            >
              {active.jenis_kelamin === "LAKI_LAKI" ? "Putra (Ikhwan)" : "Putri (Akhwat)"}
            </Badge>
          </div>

          <div className="space-y-2">
            <Label className="text-sm font-semibold">Tingkat Bacaan Awal</Label>
            <div className="grid grid-cols-2 gap-2">
              {READING_LEVELS.map((lvl) => (
                <Button
                  key={lvl.value}
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setTingkatBacaan(lvl.value)}
                  className={cn(
                    "h-10 text-xs",
                    tingkatBacaan === lvl.value
                      ? "bg-[#e2f6d4] text-[#336400] border-[#5ea500] hover:bg-[#e2f6d4]/90 font-semibold dark:bg-primary/20 dark:text-primary dark:border-primary"
                      : "bg-muted/30 text-muted-foreground"
                  )}
                >
                  {lvl.label}
                </Button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <Label className="text-sm font-semibold">Rubrik Penilaian Cepat (Skor 1 - 4)</Label>
            <div className="space-y-2">
              <QuickRubricRow label="Makhraj" value={skorMakhraj} onChange={setSkorMakhraj} />
              <QuickRubricRow label="Tajwid" value={skorTajwid} onChange={setSkorTajwid} />
              <QuickRubricRow label="Kelancaran" value={skorKelancaran} onChange={setSkorKelancaran} />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Hafalan Awal (Juz)</Label>
              <Input
                type="number"
                min={0}
                max={30}
                step="0.5"
                value={hafalanJuz}
                onChange={(e) => setHafalanJuz(e.target.value)}
              />
            </div>
            <div className="sm:col-span-2 space-y-1.5">
              <Label className="text-xs font-medium">Juz / Surah yang Sudah Dihafal</Label>
              <Input
                placeholder="Contoh: Juz 30 tuntas, Al-Mulk"
                value={hafalanSurah}
                onChange={(e) => setHafalanSurah(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Catatan Penguji</Label>
            <Textarea
              rows={3}
              placeholder="Catatan makhraj, adab, kesiapan hafalan, atau saran penempatan..."
              value={catatan}
              onChange={(e) => setCatatan(e.target.value)}
            />
          </div>
        </div>
      )}

      {/* Kolom Kanan: Rekomendasi Otomatis & Submit */}
      {active && (
        <div className="lg:col-span-4 rounded-xl border border-border bg-card p-5 space-y-4">
          <div className="space-y-1">
            <h3 className="text-base font-semibold text-foreground">
              Rekomendasi Otomatis Sistem
            </h3>
            <p className="text-xs text-muted-foreground">
              {autoRec?.alasan || "Dihitung otomatis dari tingkat bacaan, skor, dan hafalan awal."}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="space-y-1">
              <Label className="text-xs text-muted-foreground">Program Tujuan</Label>
              <Select
                value={recProgramId ? String(recProgramId) : ""}
                onValueChange={(v) => {
                  const nextId = Number(v);
                  setRecProgramId(nextId);
                  const prog = (data?.programs || []).find((p) => p.id_program === nextId);
                  setRecLevelId(prog?.levels[0]?.id_level ?? null);
                }}
              >
                <SelectTrigger className="h-9 text-xs">
                  <SelectValue placeholder="Pilih program" />
                </SelectTrigger>
                <SelectContent>
                  {(data?.programs || []).map((p) => (
                    <SelectItem key={p.id_program} value={String(p.id_program)}>
                      {p.nama_program}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs text-muted-foreground">Level Hafalan</Label>
              <Select
                value={recLevelId ? String(recLevelId) : ""}
                onValueChange={(v) => setRecLevelId(Number(v))}
              >
                <SelectTrigger className="h-9 text-xs">
                  <SelectValue placeholder="Pilih level" />
                </SelectTrigger>
                <SelectContent>
                  {(selectedProgram?.levels || []).map((l) => (
                    <SelectItem key={l.id_level} value={String(l.id_level)}>
                      {l.nama_level}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label className="text-xs font-semibold text-foreground">
              Pilih <Term code="HALAQAH" /> Tujuan (Dapat di-override)
            </Label>
            <div className="space-y-2 max-h-60 overflow-y-auto pr-0.5">
              {halaqahOptions.map((h) => (
                <HalaqahRecommendationCard
                  key={h.id_halaqah}
                  halaqah={h}
                  selected={recHalaqahId === h.id_halaqah}
                  onSelect={() => setRecHalaqahId(h.id_halaqah)}
                />
              ))}
              {halaqahOptions.length === 0 && (
                <p className="text-xs text-muted-foreground rounded-lg border border-border p-3">
                  Belum ada <Term code="HALAQAH" /> aktif di <Term code="SEKOLAH" /> ini.
                </p>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <Label className="text-xs font-semibold text-foreground">Rekomendasi Keputusan</Label>
            <div className="grid grid-cols-3 gap-2">
              {(["LULUS", "CADANGAN", "TIDAK_LULUS"] as RekomendasiKeputusanPpdb[]).map((opt) => (
                <Button
                  key={opt}
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setKeputusan(opt)}
                  className={cn(
                    "h-8 text-xs",
                    keputusan === opt &&
                      (opt === "LULUS"
                        ? "bg-[#e2f6d4] text-[#336400] border-[#5ea500] font-semibold"
                        : "bg-muted text-foreground border-foreground/30 font-semibold")
                  )}
                >
                  {opt === "LULUS" ? "Lulus" : opt === "CADANGAN" ? "Cadangan" : "Belum Lulus"}
                </Button>
              ))}
            </div>
          </div>

          <Button
            type="button"
            className="w-full h-11 gap-2"
            disabled={submitMut.isPending}
            onClick={handleSave}
          >
            <CheckCircle2 className="h-4 w-4" />
            {submitMut.isPending ? "Menyimpan..." : "Simpan & Lanjut Peserta Berikutnya"}
          </Button>
        </div>
      )}
    </div>
  );
}
