"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useForm, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { BookOpen, Loader2, Save } from "lucide-react";

import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { sekolahService, type KategoriSetoranResponse } from "@/features/sekolah";
import { getErrorMessage } from "@/utils/error";

import { setoranService } from "../../../api/services/setoranService";
import { isOfflineOrNetworkError } from "../../../api/mutations/useUpdateSetoran";
import { MushafPanel } from "../../../components/MushafPanel";
import { SetoranFormCore } from "./SetoranFormCore";
import { MAX_PENDING_AUDIO, type PendingAudioClip } from "./SetoranAudioField";
import { useDynamicSchema } from "../hooks/useDynamicSchema";
import { buildPayload } from "../hooks/usePayloadBuilder";
import { findJuzBySurahAndAyah } from "../utils/findJuz";
import { buildDefaultRubrikScores } from "../utils/rubrikDefaults";
import { getTodayString } from "../constants/form.constants";
import { getJenisKontenBadgeLabel } from "../../../utils/formatSetoranMateri";
import { syncTaqwimWithMistakes } from "../../../utils/workspaceHelpers";
import type {
  JenisKontenSetoran,
  MushafSelection,
  SetoranAudioRecord,
  SetoranAudioUploadInput,
  SetoranFormFields,
  SetoranKesalahanAyatInput,
  SetoranPayload,
  SetoranRecord,
} from "../../../types";

export interface EditSetoranSheetProps {
  isOpen: boolean;
  onClose: () => void;
  setoran: SetoranRecord | null;
  onSubmit: (
    id: number,
    payload: Partial<SetoranPayload>
  ) => Promise<{ success: boolean; offlineQueued?: boolean }>;
}

function toDateInputValue(raw?: string, timeZone?: string | null): string {
  if (!raw) return getTodayString(timeZone);
  if (/^\d{4}-\d{2}-\d{2}/.test(raw)) return raw.slice(0, 10);
  const d = new Date(raw);
  if (isNaN(d.getTime())) return getTodayString(timeZone);
  return getTodayString(timeZone, d);
}

export function EditSetoranSheet({
  isOpen,
  onClose,
  setoran,
  onSubmit,
}: EditSetoranSheetProps) {
  const [mushafSelection, setMushafSelection] = useState<MushafSelection | null>(null);
  const [mushafDrawerOpen, setMushafDrawerOpen] = useState(false);
  const [mushafMode, setMushafMode] = useState<"range" | "mistake">("range");
  const [rubrikScores, setRubrikScores] = useState<Record<number, number>>({});
  const [taqwim, setTaqwim] = useState<number>(0);
  const [mistakes, setMistakes] = useState<SetoranKesalahanAyatInput[]>([]);
  const [existingAudio, setExistingAudio] = useState<SetoranAudioRecord[]>([]);
  const [removedAudioIds, setRemovedAudioIds] = useState<number[]>([]);
  const [pendingAudioClips, setPendingAudioClips] = useState<PendingAudioClip[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== "undefined" ? navigator.onLine : true
  );

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  const detailQuery = useQuery<SetoranRecord>({
    queryKey: ["setoran-detail", setoran?.id_setoran ?? null],
    queryFn: async (): Promise<SetoranRecord> => {
      const res = await setoranService.getSetoranById(setoran!.id_setoran);
      if (!res.data) {
        throw new Error("Detail setoran tidak ditemukan");
      }
      return res.data;
    },
    enabled: Boolean(isOpen && setoran?.id_setoran),
  });

  const { data: kategoriList = [] } = useQuery<KategoriSetoranResponse[]>({
    queryKey: ["kategori-setoran"],
    queryFn: async () => {
      const res = await sekolahService.getKategori();
      return res.data || [];
    },
    enabled: isOpen,
  });

  const activeSetoran = detailQuery.data ?? setoran;
  const currentJenisKonten: JenisKontenSetoran =
    (activeSetoran?.kategori?.jenis_konten as JenisKontenSetoran) || "QURAN";
  const isQuran = currentJenisKonten === "QURAN";

  // Strictly lock edit category options to the same jenis_konten
  const allowedKategoriList = useMemo(
    () =>
      kategoriList.filter(
        (k) => ((k.jenis_konten as JenisKontenSetoran) || "QURAN") === currentJenisKonten
      ),
    [kategoriList, currentJenisKonten]
  );

  const { customFields, schema, schoolTimezone } = useDynamicSchema(currentJenisKonten);

  const form = useForm<SetoranFormFields>({
    resolver: zodResolver(schema) as Resolver<SetoranFormFields>,
    defaultValues: {
      id_santri: activeSetoran?.id_santri ?? 0,
      id_kategori: activeSetoran?.id_kategori ?? 0,
      tanggal_setoran: toDateInputValue(activeSetoran?.tanggal_setoran, schoolTimezone),
      juz: activeSetoran?.juz ?? 1,
      surat_mulai: "",
      ayat_mulai: 1,
      surat_selesai: "",
      ayat_selesai: 1,
      nama_kitab: "",
      nomor_hadits: "",
      judul_materi: "",
      taqwim: 0,
      keterangan: "",
    },
  });

  const selectedKategoriId = form.watch("id_kategori");
  const selectedTanggal = form.watch("tanggal_setoran");
  const selectedKategoriObj = useMemo(
    () =>
      allowedKategoriList.find((k) => k.id_kategori === selectedKategoriId) ??
      kategoriList.find((k) => k.id_kategori === selectedKategoriId),
    [allowedKategoriList, kategoriList, selectedKategoriId]
  );
  const activeRubrik = selectedKategoriObj?.rubrik ?? null;
  const rubrikKriteria = useMemo(() => activeRubrik?.kriteria || [], [activeRubrik]);
  const hasRubrik = rubrikKriteria.length > 0;

  const savedScoresByCriteria = useMemo(() => {
    const map: Record<number, number> = {};
    if (Array.isArray(activeSetoran?.nilai_kriteria)) {
      for (const nk of activeSetoran.nilai_kriteria) {
        map[nk.id_kriteria] = nk.nilai;
      }
    }
    return map;
  }, [activeSetoran?.nilai_kriteria]);

  // Reconcile rubrikScores & nilai_kriteria whenever kategori/rubrik changes
  useEffect(() => {
    if (!isOpen || !selectedKategoriObj) return;
    if (hasRubrik) {
      const currentFormScores = form.getValues("nilai_kriteria") || {};
      const sourceScores =
        selectedKategoriId === activeSetoran?.id_kategori
          ? { ...savedScoresByCriteria, ...currentFormScores }
          : currentFormScores;
      const nextScores = buildDefaultRubrikScores(
        rubrikKriteria,
        sourceScores,
        true
      );
      setRubrikScores(nextScores);
      form.setValue("nilai_kriteria", nextScores);
    } else {
      setRubrikScores({});
      form.setValue("nilai_kriteria", undefined);
    }
  }, [
    isOpen,
    selectedKategoriId,
    selectedKategoriObj,
    hasRubrik,
    rubrikKriteria,
    activeSetoran?.id_setoran,
    activeSetoran?.id_kategori,
    savedScoresByCriteria,
    form,
  ]);

  // Hydrate form when detail loads or modal opens
  useEffect(() => {
    if (!isOpen || !activeSetoran) return;

    const suratParts = (activeSetoran.surat || "").split(" - ");
    const suratMulai = suratParts[0]?.trim() || "";
    const suratSelesai = suratParts[1]?.trim() || suratMulai;
    const ayatParts = (activeSetoran.ayat || "1-1").split("-");

    const loadedScores: Record<number, number> = {};
    if (Array.isArray(activeSetoran.nilai_kriteria)) {
      for (const nk of activeSetoran.nilai_kriteria) {
        loadedScores[nk.id_kriteria] = nk.nilai;
      }
    }

    const loadedMistakes: SetoranKesalahanAyatInput[] = Array.isArray(activeSetoran.kesalahan_ayat)
      ? activeSetoran.kesalahan_ayat.map((k) => ({
          id_ayat_global: k.id_ayat_global,
          jenis_kesalahan: k.jenis_kesalahan,
          catatan: k.catatan ?? null,
          surah_name: k.ayat?.surah?.nama_latin,
          nomor_ayat: k.ayat?.nomor_ayat,
          halaman: k.ayat?.halaman ?? null,
        }))
      : [];

    const initialTaqwim = syncTaqwimWithMistakes(
      activeSetoran.taqwim ?? 0,
      loadedMistakes.length
    );

    form.reset({
      id_santri: activeSetoran.id_santri,
      id_sesi: activeSetoran.id_sesi ?? undefined,
      id_kategori: activeSetoran.id_kategori,
      tanggal_setoran: toDateInputValue(activeSetoran.tanggal_setoran, schoolTimezone),
      juz: activeSetoran.juz || 1,
      surat_mulai: suratMulai,
      surat_selesai: suratSelesai,
      ayat_mulai: activeSetoran.start_ayat || parseInt(ayatParts[0], 10) || 1,
      ayat_selesai: activeSetoran.end_ayat || parseInt(ayatParts[1], 10) || 1,
      nama_kitab: activeSetoran.nama_kitab || "",
      nomor_hadits: activeSetoran.nomor_hadits || "",
      judul_materi: activeSetoran.judul_materi || "",
      taqwim: initialTaqwim,
      keterangan: activeSetoran.keterangan || "",
      custom_values: (activeSetoran.custom_values as Record<string, any>) || {},
      nilai_kriteria: Object.keys(loadedScores).length > 0 ? loadedScores : undefined,
    });

    setRubrikScores(loadedScores);
    setMistakes(loadedMistakes);
    setTaqwim(initialTaqwim);
    setExistingAudio(Array.isArray(activeSetoran.audio_records) ? activeSetoran.audio_records : []);
    setRemovedAudioIds([]);
    setPendingAudioClips([]);
    setMushafSelection(null);
  }, [isOpen, activeSetoran?.id_setoran, detailQuery.data]);

  const activeExistingAudioCount = useMemo(
    () => existingAudio.filter((a) => !removedAudioIds.includes(a.id_audio)).length,
    [existingAudio, removedAudioIds]
  );

  const handleAddPendingAudioClip = useCallback(
    (clip: PendingAudioClip) => {
      const remainingQuota = Math.max(0, MAX_PENDING_AUDIO - activeExistingAudioCount);
      if (remainingQuota <= 0) {
        URL.revokeObjectURL(clip.previewUrl);
        toast.warning(
          `Batas maksimal ${MAX_PENDING_AUDIO} rekaman audio per setoran telah tercapai.`
        );
        return;
      }
      setPendingAudioClips((prev) => {
        if (prev.length >= remainingQuota) {
          URL.revokeObjectURL(clip.previewUrl);
          toast.warning(
            `Batas maksimal ${MAX_PENDING_AUDIO} rekaman audio per setoran telah tercapai.`
          );
          return prev;
        }
        return [...prev, clip];
      });
    },
    [activeExistingAudioCount]
  );

  const handleClose = () => {
    setPendingAudioClips((prev) => {
      prev.forEach((c) => URL.revokeObjectURL(c.previewUrl));
      return [];
    });
    setMushafDrawerOpen(false);
    onClose();
  };

  const handleSubmitForm = async (values: any) => {
    if (!activeSetoran) return;
    setIsSaving(true);
    try {
      let uploadedAudio: SetoranAudioUploadInput[] = [];
      const currentlyOnline =
        isOnline && (typeof navigator === "undefined" || navigator.onLine);
      if (pendingAudioClips.length > 0) {
        if (!currentlyOnline) {
          toast.warning(
            "Koneksi offline: rekaman audio tidak dapat diunggah saat ini dan tetap dipertahankan di form. Sambungkan internet lalu simpan ulang, atau hapus lampiran audio untuk menyimpan perubahan tanpa audio secara offline."
          );
          return;
        }
        try {
          uploadedAudio = await Promise.all(
            pendingAudioClips.map((clip) =>
              setoranService.uploadAudioBlob(clip.blob, clip.fileName, clip.durationSec)
            )
          );
        } catch (err) {
          if (isOfflineOrNetworkError(err)) {
            toast.error(
              "Koneksi terputus saat mengunggah rekaman audio. Rekaman lokal tetap dipertahankan — silakan coba lagi saat online."
            );
          } else {
            toast.error(getErrorMessage(err, "Gagal mengunggah rekaman audio setoran"));
          }
          return;
        }
      }

      const payload = buildPayload(
        { ...values, taqwim },
        mushafSelection,
        hasRubrik,
        {
          jenisKonten: currentJenisKonten,
          kesalahanAyat: isQuran ? mistakes : undefined,
          audioRecords: uploadedAudio,
          removeAudioIds: removedAudioIds,
        }
      );

      const res = await onSubmit(activeSetoran.id_setoran, payload);
      if (res.success) {
        handleClose();
      }
    } catch (err) {
      toast.error(getErrorMessage(err, "Gagal memperbarui setoran"));
    } finally {
      setIsSaving(false);
    }
  };

  const handleApplyMushafSelection = (sel: MushafSelection) => {
    setMushafSelection(sel);
    form.setValue("surat_mulai", sel.startSurahName);
    form.setValue("ayat_mulai", sel.startAyah);
    form.setValue("surat_selesai", sel.endSurahName);
    form.setValue("ayat_selesai", sel.endAyah);
    form.setValue("juz", findJuzBySurahAndAyah(sel.startSurahName, sel.startAyah));
  };

  const handleAddMistake = (mistake: SetoranKesalahanAyatInput) => {
    setMistakes((prev) => {
      const next = [...prev, mistake];
      setTaqwim((curr) => {
        const synced = syncTaqwimWithMistakes(curr, next.length);
        form.setValue("taqwim", synced);
        return synced;
      });
      return next;
    });
  };

  return (
    <>
      <Sheet open={isOpen} onOpenChange={(open) => !open && handleClose()}>
        <SheetContent
          side="right"
          className="w-full sm:max-w-[640px] p-0 flex flex-col gap-0"
        >
          <SheetHeader className="px-5 py-4 border-b border-border shrink-0">
            <div className="flex items-center gap-2 pr-6">
              <SheetTitle className="text-base font-bold">
                Edit Setoran
              </SheetTitle>
              <Badge variant="outline" className="text-[10px] px-2 py-0 h-5">
                {getJenisKontenBadgeLabel(currentJenisKonten)}
              </Badge>
            </div>
            <SheetDescription className="text-xs">
              {activeSetoran?.santri?.nama_santri
                ? `Perbarui rincian setoran ${activeSetoran.santri.nama_santri}.`
                : "Perbarui rincian setoran santri."}
            </SheetDescription>
          </SheetHeader>

          <ScrollArea className="flex-1 min-h-0">
            <div className="p-5 space-y-4">
              {detailQuery.isLoading ? (
                <div className="py-12 flex flex-col items-center justify-center gap-2 text-xs text-muted-foreground">
                  <Loader2 className="h-5 w-5 animate-spin text-primary" />
                  Memuat detail setoran...
                </div>
              ) : (
                <>
                  {/* Locked Kategori & Tanggal */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl border border-border bg-muted/20 p-3.5">
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-foreground">
                        Kategori Setoran
                      </label>
                      <Select
                        value={selectedKategoriId ? String(selectedKategoriId) : ""}
                        onValueChange={(v) => form.setValue("id_kategori", Number(v))}
                      >
                        <SelectTrigger className="h-9 text-xs bg-background">
                          <SelectValue placeholder="Pilih kategori..." />
                        </SelectTrigger>
                        <SelectContent>
                          {allowedKategoriList.map((k) => (
                            <SelectItem key={k.id_kategori} value={String(k.id_kategori)} className="text-xs">
                              {k.nama_kategori}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <p className="text-[10px] text-muted-foreground">
                        Dibatasi ke jenis konten {getJenisKontenBadgeLabel(currentJenisKonten)}.
                      </p>
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-foreground">
                        Tanggal Setoran
                      </label>
                      <Input
                        type="date"
                        value={selectedTanggal || ""}
                        onChange={(e) => form.setValue("tanggal_setoran", e.target.value)}
                        className="h-9 text-xs bg-background"
                      />
                    </div>
                  </div>

                  <SetoranFormCore
                    mode="edit-sheet"
                    formId="edit-setoran-sheet-form"
                    form={form}
                    jenisKonten={currentJenisKonten}
                    customFields={customFields}
                    mushafSelection={mushafSelection}
                    setMushafSelection={setMushafSelection}
                    activeRubrik={activeRubrik}
                    rubrikScores={rubrikScores}
                    onRubrikScoresChange={setRubrikScores}
                    taqwim={taqwim}
                    onTaqwimChange={(next) => {
                      const clamped = syncTaqwimWithMistakes(next, mistakes.length);
                      setTaqwim(clamped);
                      form.setValue("taqwim", clamped);
                    }}
                    mistakes={mistakes}
                    onMistakesChange={(next) => {
                      setMistakes(next);
                      setTaqwim((curr) => {
                        const synced = syncTaqwimWithMistakes(curr, next.length);
                        form.setValue("taqwim", synced);
                        return synced;
                      });
                    }}
                    setoranId={activeSetoran?.id_setoran ?? null}
                    existingAudio={existingAudio}
                    removedAudioIds={removedAudioIds}
                    onToggleRemoveExistingAudio={(idAudio) =>
                      setRemovedAudioIds((prev) =>
                        prev.includes(idAudio)
                          ? prev.filter((id) => id !== idAudio)
                          : [...prev, idAudio]
                      )
                    }
                    pendingAudioClips={pendingAudioClips}
                    onAddPendingAudioClip={handleAddPendingAudioClip}
                    onRemovePendingAudioClip={(id) =>
                      setPendingAudioClips((prev) => {
                        const target = prev.find((c) => c.id === id);
                        if (target) URL.revokeObjectURL(target.previewUrl);
                        return prev.filter((c) => c.id !== id);
                      })
                    }
                    isOffline={!isOnline}
                    isSessionValid
                    isEditMode
                    isSubmitting={isSaving}
                    onSubmitForm={handleSubmitForm}
                    onOpenMushafRange={
                      isQuran
                        ? () => {
                            setMushafMode("range");
                            setMushafDrawerOpen(true);
                          }
                        : undefined
                    }
                    onOpenMushafMistakes={
                      isQuran
                        ? () => {
                            setMushafMode("mistake");
                            setMushafDrawerOpen(true);
                          }
                        : undefined
                    }
                  />
                </>
              )}
            </div>
          </ScrollArea>

          <SheetFooter className="px-5 py-3.5 border-t border-border bg-muted/10 flex flex-row items-center justify-between gap-2 shrink-0">
            <div>
              {isQuran ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-9 text-xs gap-1.5"
                  onClick={() => {
                    setMushafMode("range");
                    setMushafDrawerOpen(true);
                  }}
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  Buka Mushaf
                </Button>
              ) : null}
            </div>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-9 text-xs"
                onClick={handleClose}
                disabled={isSaving}
              >
                Batal
              </Button>
              <Button
                type="submit"
                form="edit-setoran-sheet-form"
                size="sm"
                className="h-9 text-xs font-semibold gap-1.5"
                disabled={isSaving || detailQuery.isLoading}
              >
                {isSaving ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Save className="h-3.5 w-3.5" />
                )}
                Simpan Perubahan
              </Button>
            </div>
          </SheetFooter>
        </SheetContent>
      </Sheet>

      {/* Nested Mushaf Drawer */}
      <Sheet open={mushafDrawerOpen} onOpenChange={setMushafDrawerOpen}>
        <SheetContent side="right" className="w-full sm:max-w-lg p-0 flex flex-col">
          <SheetHeader className="sr-only">
            <SheetTitle>Pilih Ayat dari Mushaf</SheetTitle>
          </SheetHeader>
          <MushafPanel
            initialPage={activeSetoran?.start_page ?? activeSetoran?.end_page ?? 1}
            selection={mushafSelection}
            onApplySelection={handleApplyMushafSelection}
            interactionMode={mushafMode}
            onInteractionModeChange={setMushafMode}
            mistakes={mistakes}
            onAddMistake={handleAddMistake}
            onClose={() => setMushafDrawerOpen(false)}
            isDrawer
          />
        </SheetContent>
      </Sheet>
    </>
  );
}
