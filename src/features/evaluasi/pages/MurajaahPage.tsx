import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { format } from "date-fns";
import { Repeat, Search, Mic, Sparkles, Clock, Loader2, ShieldCheck } from "lucide-react";
import { evaluasiService } from "../api/evaluasiService";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";

export default function MurajaahPage() {
  const [srsInput, setSrsInput] = useState({
    interval: "3",
    ease: "2.5",
    taqwim: "85",
    mistakes: "1",
  });
  const [submittedSrsParams, setSubmittedSrsParams] = useState({
    interval: 3,
    ease: 2.5,
    taqwim: 85,
    mistakes: 1,
  });
  const [mutasyabihatQuery, setMutasyabihatQuery] = useState("");
  const [searchSubmitted, setSearchSubmitted] = useState("");
  const [audioFileName, setAudioFileName] = useState("rekaman-murajaah.webm");
  const [audioContentType, setAudioContentType] = useState("audio/webm");
  const [selectedAudioFile, setSelectedAudioFile] = useState<File | null>(null);

  const MAX_AUDIO_UPLOAD_BYTES = 20 * 1024 * 1024;
  const ALLOWED_AUDIO_TYPES = new Set([
    "audio/webm",
    "audio/mpeg",
    "audio/mp4",
    "audio/ogg",
    "audio/wav",
  ]);

  const handleSelectAudioFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = e.target.files?.[0] || null;
    setSelectedAudioFile(picked);
    if (picked) {
      setAudioFileName(picked.name);
      const baseMime = (picked.type || "").split(";")[0].trim().toLowerCase();
      if (ALLOWED_AUDIO_TYPES.has(baseMime)) {
        setAudioContentType(baseMime);
      } else if (baseMime === "audio/mp3") {
        setAudioContentType("audio/mpeg");
      } else if (baseMime === "audio/m4a" || baseMime === "audio/x-m4a") {
        setAudioContentType("audio/mp4");
      } else if (baseMime === "audio/x-wav") {
        setAudioContentType("audio/wav");
      }
    }
  };

  const {
    data: srsResult,
    isLoading: loadingSrs,
    isFetching: fetchingSrs,
    isError: isSrsError,
    error: srsError,
  } = useQuery({
    queryKey: ["murajaah-srs", submittedSrsParams],
    queryFn: () => evaluasiService.simulateSrsQueue(submittedSrsParams),
  });

  const handleRecalcSrs = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const interval = Number(srsInput.interval);
    const ease = Number(srsInput.ease);
    const taqwim = Number(srsInput.taqwim);
    const mistakes = Number(srsInput.mistakes);

    if (!Number.isFinite(interval) || interval < 1 || interval > 365) {
      toast.error("Interval harus antara 1 dan 365 hari");
      return;
    }
    if (!Number.isFinite(ease) || ease < 1.3 || ease > 3.0) {
      toast.error("Ease Factor harus antara 1.3 dan 3.0");
      return;
    }
    if (!Number.isFinite(taqwim) || taqwim < 0 || taqwim > 100) {
      toast.error("Skor Taqwim harus antara 0 dan 100");
      return;
    }
    if (!Number.isFinite(mistakes) || mistakes < 0 || mistakes > 1000) {
      toast.error("Jumlah kesalahan harus >= 0");
      return;
    }

    setSubmittedSrsParams({
      interval: Math.floor(interval),
      ease,
      taqwim,
      mistakes: Math.floor(mistakes),
    });
  };

  const {
    data: mutasyabihatResults = [],
    isFetching: searchingMutasyabihat,
    isError: isMutasyabihatError,
    error: mutasyabihatError,
  } = useQuery({
    queryKey: ["murajaah-mutasyabihat", searchSubmitted],
    queryFn: () => evaluasiService.searchMutasyabihat(searchSubmitted),
    enabled: Boolean(searchSubmitted),
  });

  const presignMutation = useMutation({
    mutationFn: async () => {
      const cleanName = audioFileName.trim();
      if (!cleanName) {
        throw new Error("Nama file audio wajib diisi");
      }
      if (selectedAudioFile && selectedAudioFile.size > MAX_AUDIO_UPLOAD_BYTES) {
        throw new Error("Ukuran file audio melebihi batas maksimal 20 MB");
      }
      const presigned = await evaluasiService.presignAudioSetoran({
        file_name: cleanName,
        content_type: audioContentType,
      });

      if (selectedAudioFile) {
        const uploadTarget = presigned.uploadUrl || presigned.url;
        if (!uploadTarget) {
          throw new Error("Server tidak mengembalikan URL unggah audio yang valid");
        }
        const uploadRes = await fetch(uploadTarget, {
          method: "PUT",
          headers: { "Content-Type": audioContentType },
          body: selectedAudioFile,
        });
        if (!uploadRes.ok) {
          throw new Error(`Gagal mengunggah audio ke storage (HTTP ${uploadRes.status})`);
        }
      }

      return { ...presigned, uploaded: Boolean(selectedAudioFile) };
    },
    onSuccess: (data) => {
      toast.success(
        data.uploaded
          ? "Berkas audio berhasil diunggah ke storage terenkripsi"
          : "URL unggah audio terenkripsi berhasil disiapkan"
      );
    },
    onError: (err: unknown) => {
      toast.error(
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
          (err instanceof Error ? err.message : "") ||
          "Gagal memproses unggah audio"
      );
    },
  });

  const formatDueDate = (raw?: string) => {
    if (!raw) return "-";
    const d = new Date(raw);
    return Number.isNaN(d.getTime()) ? "-" : format(d, "dd MMM yyyy, HH:mm");
  };

  const priorityColor = (priority?: string) => {
    if (priority === "HIGH") return "destructive";
    if (priority === "MEDIUM") return "secondary";
    return "default";
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="border-b pb-5">
        <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
          <Repeat className="h-6 w-6 text-primary" />
          Murajaah SRS &amp; Mutasyabihat
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Kalkulator jadwal pengulangan hafalan (SM-2 Spaced Repetition), pencarian ayat serupa, dan unggah audio setoran.
        </p>
      </div>

      <Tabs defaultValue="srs" className="space-y-4">
        <TabsList>
          <TabsTrigger value="srs">Kalkulator Jadwal SRS</TabsTrigger>
          <TabsTrigger value="mutasyabihat">Ayat Mutasyabihat</TabsTrigger>
          <TabsTrigger value="audio">Audio Setoran Terenkripsi</TabsTrigger>
        </TabsList>

        <TabsContent value="srs">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <Card className="lg:col-span-5">
              <CardHeader>
                <CardTitle className="text-base">Parameter Evaluasi Setoran</CardTitle>
                <CardDescription className="text-xs">
                  Sesuaikan nilai taqwim dan jumlah kesalahan ayat untuk menghitung jadwal murajaah berikutnya.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label className="text-xs">Interval Sebelumnya (hari)</Label>
                    <Input
                      type="number"
                      min={1}
                      value={srsInput.interval}
                      onChange={(e) => setSrsInput((p) => ({ ...p, interval: e.target.value }))}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">Ease Factor (min 1.3)</Label>
                    <Input
                      type="number"
                      step="0.1"
                      min={1.3}
                      max={3.0}
                      value={srsInput.ease}
                      onChange={(e) => setSrsInput((p) => ({ ...p, ease: e.target.value }))}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">Skor Taqwim (0 - 100)</Label>
                    <Input
                      type="number"
                      min={0}
                      max={100}
                      value={srsInput.taqwim}
                      onChange={(e) => setSrsInput((p) => ({ ...p, taqwim: e.target.value }))}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">Jumlah Kesalahan</Label>
                    <Input
                      type="number"
                      min={0}
                      value={srsInput.mistakes}
                      onChange={(e) => setSrsInput((p) => ({ ...p, mistakes: e.target.value }))}
                    />
                  </div>
                </div>
                <Button onClick={() => handleRecalcSrs()} disabled={fetchingSrs} className="w-full" size="sm">
                  {fetchingSrs ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Sparkles className="h-4 w-4 mr-2" />}
                  Hitung Ulang Jadwal Murajaah
                </Button>
              </CardContent>
            </Card>

            <Card className="lg:col-span-7">
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Clock className="h-4 w-4 text-primary" />
                  Rekomendasi Jadwal Murajaah
                </CardTitle>
              </CardHeader>
              <CardContent>
                {loadingSrs ? (
                  <div className="py-10 flex items-center justify-center gap-2 text-muted-foreground text-sm">
                    <Loader2 className="h-4 w-4 animate-spin" /> Menghitung algoritma SM-2...
                  </div>
                ) : isSrsError ? (
                  <div className="py-8 text-center text-sm text-destructive">
                    Gagal menghitung jadwal SRS:{" "}
                    {(srsError as { response?: { data?: { message?: string } } })?.response?.data?.message ||
                      (srsError instanceof Error ? srsError.message : "Terjadi kesalahan")}
                  </div>
                ) : srsResult ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="rounded-lg border p-4 bg-muted/20">
                      <p className="text-xs text-muted-foreground">Interval Berikutnya</p>
                      <p className="text-2xl font-bold text-primary mt-1">
                        {srsResult.nextIntervalDays} Hari
                      </p>
                    </div>
                    <div className="rounded-lg border p-4 bg-muted/20">
                      <p className="text-xs text-muted-foreground">Prioritas Pengulangan</p>
                      <div className="mt-2">
                        <Badge variant={priorityColor(srsResult.priority)}>
                          {srsResult.priority}
                        </Badge>
                      </div>
                    </div>
                    <div className="rounded-lg border p-4 bg-muted/20">
                      <p className="text-xs text-muted-foreground">Ease Factor Baru</p>
                      <p className="text-xl font-semibold mt-1">{srsResult.nextEaseFactor}</p>
                    </div>
                    <div className="rounded-lg border p-4 bg-muted/20">
                      <p className="text-xs text-muted-foreground">Jatuh Tempo Murajaah</p>
                      <p className="text-sm font-semibold mt-1">
                        {formatDueDate(srsResult.nextMurajaahDue)}
                      </p>
                    </div>
                  </div>
                ) : null}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="mutasyabihat">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Detektor Ayat Mutasyabihat (Serupa)</CardTitle>
              <CardDescription className="text-xs">
                Cari potongan ayat Arab atau kata kunci surah untuk mengantisipasi ayat yang sering tertukar saat murajaah.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setSearchSubmitted(mutasyabihatQuery.trim());
                }}
                className="flex flex-col sm:flex-row gap-2"
              >
                <Input
                  value={mutasyabihatQuery}
                  onChange={(e) => setMutasyabihatQuery(e.target.value)}
                  placeholder="Ketik kata/potongan ayat atau nama surah (contoh: أولئك على هدى)..."
                  dir="auto"
                />
                <Button type="submit" disabled={searchingMutasyabihat}>
                  <Search className="h-4 w-4 mr-2" /> Cari
                </Button>
              </form>

              {searchingMutasyabihat ? (
                <div className="py-8 text-center text-sm text-muted-foreground">Mencari ayat mutasyabihat...</div>
              ) : isMutasyabihatError ? (
                <div className="py-8 text-center text-sm text-destructive border border-destructive/30 bg-destructive/5 rounded-md">
                  Gagal mencari ayat mutasyabihat:{" "}
                  {(mutasyabihatError as { response?: { data?: { message?: string } } })?.response?.data?.message ||
                    (mutasyabihatError instanceof Error ? mutasyabihatError.message : "Terjadi kesalahan")}
                </div>
              ) : !searchSubmitted ? (
                <div className="py-8 text-center text-xs text-muted-foreground border rounded-md border-dashed">
                  Masukkan potongan ayat Arab atau nama surah (contoh: Al-Baqarah, Al-Kafirun, atau أولئك على هدى) lalu klik Cari.
                </div>
              ) : mutasyabihatResults.length === 0 ? (
                <div className="py-8 text-center text-xs text-muted-foreground border rounded-md border-dashed">
                  Belum ada pasangan mutasyabihat yang cocok. Coba kata kunci atau potongan ayat lain.
                </div>
              ) : (
                <div className="space-y-3">
                  {mutasyabihatResults.map((item, idx) => (
                    <div key={`${item.surahId}-${item.ayat}-${idx}`} className="rounded-lg border p-4 space-y-1.5">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <span className="font-semibold text-sm">
                          QS. {item.surah} ({item.surahId}) : Ayat {item.ayat}
                        </span>
                        <div className="flex items-center gap-1.5">
                          {item.source === "CURATED_OR_EXACT_MATCH" && (
                            <Badge variant="secondary" className="text-[10px]">
                              Kurasi Standar
                            </Badge>
                          )}
                          {item.similarity != null && (
                            <Badge variant="outline" className="text-xs">
                              Kemiripan {Math.round(item.similarity * 100)}%
                            </Badge>
                          )}
                        </div>
                      </div>
                      {item.text && (
                        <p className="text-lg font-arabic text-right leading-loose" dir="rtl">
                          {item.text}
                        </p>
                      )}
                      {item.catatanPerbedaan && (
                        <p className="text-xs text-muted-foreground">{item.catatanPerbedaan}</p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="audio">
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Mic className="h-4 w-4 text-primary" />
                Pre-Signed Upload Rekaman Audio Setoran
              </CardTitle>
              <CardDescription className="text-xs">
                Menyiapkan URL unggah object storage terenkripsi (AES-256 at rest) untuk arsip audio murajaah.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <Label className="text-xs">Pilih File Audio (opsional, maks. 20 MB)</Label>
                <Input type="file" accept="audio/*" onChange={handleSelectAudioFile} />
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                <Input
                  value={audioFileName}
                  onChange={(e) => setAudioFileName(e.target.value)}
                  placeholder="rekaman-murajaah.webm"
                />
                <select
                  aria-label="Format audio"
                  value={audioContentType}
                  onChange={(e) => setAudioContentType(e.target.value)}
                  className="h-9 rounded-md border bg-background px-3 text-xs"
                >
                  <option value="audio/webm">audio/webm</option>
                  <option value="audio/mpeg">audio/mpeg (MP3)</option>
                  <option value="audio/mp4">audio/mp4 (M4A)</option>
                  <option value="audio/ogg">audio/ogg</option>
                  <option value="audio/wav">audio/wav</option>
                </select>
                <Button onClick={() => presignMutation.mutate()} disabled={presignMutation.isPending}>
                  {presignMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                  {selectedAudioFile ? "Unggah Audio" : "Generate URL Unggah"}
                </Button>
              </div>

              {presignMutation.data && (
                <div className="rounded-lg border p-4 bg-muted/20 space-y-2 text-xs">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-2 font-semibold text-emerald-600 dark:text-emerald-400">
                      <ShieldCheck className="h-4 w-4" />
                      {presignMutation.data.uploaded
                        ? "Berkas Audio Terunggah"
                        : "Storage Key & Signed URL Siap"}
                    </div>
                    <Badge variant={presignMutation.data.uploaded ? "default" : "secondary"} className="text-[10px]">
                      {presignMutation.data.uploaded ? "Uploaded" : "URL Only"}
                    </Badge>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Storage Key: </span>
                    <code className="break-all bg-background px-1.5 py-0.5 rounded border">
                      {presignMutation.data.storageKey}
                    </code>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Upload URL: </span>
                    <code className="break-all bg-background px-1.5 py-0.5 rounded border">
                      {presignMutation.data.uploadUrl}
                    </code>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
