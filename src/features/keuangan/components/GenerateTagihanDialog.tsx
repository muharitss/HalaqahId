import { useState } from "react";
import { CalendarPlus, Info } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { Term } from "@/components/ui/Term";
import { useGenerateBulananPreview, useJenisTagihan } from "../api/queries/useKeuanganQueries";
import {
  useCreateTagihanInsidental,
  useGenerateTagihanBulanan,
} from "../api/mutations/useKeuanganMutations";
import { formatRupiah, getCurrentPeriode, getRecentPeriodes } from "../utils/format";

interface GenerateTagihanDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultPeriode?: string;
}

export function GenerateTagihanDialog({
  open,
  onOpenChange,
  defaultPeriode,
}: GenerateTagihanDialogProps) {
  const [periode, setPeriode] = useState(defaultPeriode || getCurrentPeriode());
  const [idJenisInsidental, setIdJenisInsidental] = useState<string>("");
  const [judulInsidental, setJudulInsidental] = useState("");
  const [nominalInsidental, setNominalInsidental] = useState("");
  const [targetScope, setTargetScope] = useState<"SEMUA" | "HALAQAH" | "SANTRI">("SEMUA");
  const [targetId, setTargetId] = useState("");

  const periodes = getRecentPeriodes(12);
  const { data: preview, isLoading: isLoadingPreview } = useGenerateBulananPreview(periode, open);
  const { data: jenisList = [] } = useJenisTagihan();
  const generateBulanan = useGenerateTagihanBulanan();
  const createInsidental = useCreateTagihanInsidental();

  const insidentalOptions = jenisList.filter((j) => j.kategori === "INSIDENTAL" && j.is_active);

  const handleGenerateBulanan = async () => {
    await generateBulanan.mutateAsync({ periode_bulan: periode });
    onOpenChange(false);
  };

  const handleCreateInsidental = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!idJenisInsidental) return;
    const payload: Record<string, unknown> = {
      id_jenis_tagihan: Number(idJenisInsidental),
      target_scope: targetScope,
      ...(judulInsidental.trim() ? { judul_tagihan: judulInsidental.trim() } : {}),
      ...(nominalInsidental ? { nominal_awal: Number(nominalInsidental) } : {}),
      ...(targetScope === "HALAQAH" && targetId ? { id_halaqah: Number(targetId) } : {}),
      ...(targetScope === "SANTRI" && targetId ? { id_santri: Number(targetId) } : {}),
    };
    await createInsidental.mutateAsync(payload);
    setJudulInsidental("");
    setNominalInsidental("");
    setTargetId("");
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[520px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CalendarPlus className="h-5 w-5 text-primary" />
            Terbitkan Tagihan <Term code="SANTRI" />
          </DialogTitle>
          <DialogDescription>
            Buat tagihan bulanan secara otomatis (idempoten) atau terbitkan tagihan insidental seperti Daftar Ulang, Ujian Tasmi&apos;, dan Haflah.
          </DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="bulanan" className="w-full space-y-4">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="bulanan">Tagihan Bulanan</TabsTrigger>
            <TabsTrigger value="insidental">Tagihan Insidental</TabsTrigger>
          </TabsList>

          <TabsContent value="bulanan" className="space-y-4">
            <div className="space-y-2">
              <Label>Periode Bulan</Label>
              <Select value={periode} onValueChange={setPeriode}>
                <SelectTrigger>
                  <SelectValue placeholder="Pilih periode bulan" />
                </SelectTrigger>
                <SelectContent>
                  {periodes.map((p) => (
                    <SelectItem key={p.value} value={p.value}>
                      {p.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {isLoadingPreview ? (
              <div className="space-y-2">
                <Skeleton className="h-20 w-full" />
              </div>
            ) : preview ? (
              <div className="rounded-lg border border-border bg-muted/30 p-4 space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Tagihan Reguler / Subsidi baru</span>
                  <span className="font-semibold tabular-nums">{preview.akan_dibuat_reguler} santri</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Penerima Beasiswa Penuh (Rp 0)</span>
                  <span className="font-semibold tabular-nums">{preview.akan_dibuat_beasiswa} santri</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Dilewati (sudah ada tagihan aktif)</span>
                  <span className="font-semibold tabular-nums">{preview.dilewati_sudah_ada} santri</span>
                </div>
                <div className="flex justify-between border-t border-border pt-2">
                  <span className="font-medium">Estimasi Total Tagihan</span>
                  <span className="font-bold text-foreground tabular-nums">
                    {formatRupiah(preview.estimasi_nominal_netto)}
                  </span>
                </div>
              </div>
            ) : null}

            <Alert>
              <Info className="h-4 w-4" />
              <AlertDescription className="text-xs">
                Aman diklik ulang. Sistem otomatis melewati santri berstatus Keluar/Lulus/Cuti dan mencegah tagihan ganda pada periode yang sama.
              </AlertDescription>
            </Alert>

            <DialogFooter>
              <Button variant="outline" onClick={() => onOpenChange(false)}>
                Batal
              </Button>
              <Button
                onClick={handleGenerateBulanan}
                disabled={generateBulanan.isPending || !preview || preview.akan_dibuat_total === 0}
              >
                {generateBulanan.isPending ? "Menerbitkan..." : "Generate Tagihan"}
              </Button>
            </DialogFooter>
          </TabsContent>

          <TabsContent value="insidental">
            <form onSubmit={handleCreateInsidental} className="space-y-4">
              <div className="space-y-2">
                <Label>Jenis Tagihan Insidental</Label>
                <Select
                  value={idJenisInsidental}
                  onValueChange={(val) => {
                    setIdJenisInsidental(val);
                    const found = insidentalOptions.find((j) => String(j.id_jenis_tagihan) === val);
                    if (found) {
                      setJudulInsidental(found.nama_tagihan);
                      setNominalInsidental(String(found.nominal_default));
                    }
                  }}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Pilih jenis tagihan..." />
                  </SelectTrigger>
                  <SelectContent>
                    {insidentalOptions.map((j) => (
                      <SelectItem key={j.id_jenis_tagihan} value={String(j.id_jenis_tagihan)}>
                        {j.nama_tagihan} ({formatRupiah(j.nominal_default)})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="judul-insidental">Judul Tagihan</Label>
                <Input
                  id="judul-insidental"
                  value={judulInsidental}
                  onChange={(e) => setJudulInsidental(e.target.value)}
                  placeholder="Contoh: Daftar Ulang 2026/2027"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label htmlFor="nominal-insidental">Nominal (Rp)</Label>
                  <Input
                    id="nominal-insidental"
                    type="number"
                    min={0}
                    value={nominalInsidental}
                    onChange={(e) => setNominalInsidental(e.target.value)}
                    placeholder="150000"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Target Penerima</Label>
                  <Select
                    value={targetScope}
                    onValueChange={(v) => setTargetScope(v as "SEMUA" | "HALAQAH" | "SANTRI")}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="SEMUA">Semua Santri Aktif</SelectItem>
                      <SelectItem value="HALAQAH">Satu Halaqah (ID)</SelectItem>
                      <SelectItem value="SANTRI">Satu Santri (ID)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {targetScope !== "SEMUA" && (
                <div className="space-y-2">
                  <Label htmlFor="target-id">
                    {targetScope === "HALAQAH" ? "ID Halaqah" : "ID Santri"}
                  </Label>
                  <Input
                    id="target-id"
                    type="number"
                    min={1}
                    value={targetId}
                    onChange={(e) => setTargetId(e.target.value)}
                    required
                    placeholder={`Masukkan ID ${targetScope.toLowerCase()}`}
                  />
                </div>
              )}

              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                  Batal
                </Button>
                <Button type="submit" disabled={createInsidental.isPending || !idJenisInsidental}>
                  {createInsidental.isPending ? "Menyimpan..." : "Terbitkan Tagihan"}
                </Button>
              </DialogFooter>
            </form>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
