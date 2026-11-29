import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { format } from "date-fns";
import { ArrowUpCircle, GraduationCap, Loader2 } from "lucide-react";
import { kurikulumService } from "@/features/akademik/api/kurikulumService";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

interface SantriAkademikTabProps {
  santriId: number;
  currentLevelId?: number | null;
}

export function SantriAkademikTab({ santriId, currentLevelId }: SantriAkademikTabProps) {
  const queryClient = useQueryClient();
  const [selectedLevelId, setSelectedLevelId] = useState<string>(currentLevelId ? String(currentLevelId) : "");
  const [alasan, setAlasan] = useState("");

  const { data: programs = [] } = useQuery({
    queryKey: ["kurikulum-programs"],
    queryFn: kurikulumService.getPrograms,
  });

  const { data: tahunAjaranList = [] } = useQuery({
    queryKey: ["kurikulum-tahun-ajaran"],
    queryFn: kurikulumService.getTahunAjaran,
  });

  const { data: riwayat = [], isLoading: loadingRiwayat } = useQuery({
    queryKey: ["santri-riwayat-akademik", santriId],
    queryFn: () => kurikulumService.getRiwayatAkademikSantri(santriId),
  });

  const allLevels = programs.flatMap((p) =>
    (p.levels || []).map((l) => ({
      ...l,
      programName: p.nama_program,
    }))
  );

  const activeTahun = tahunAjaranList.find((t) => t.is_aktif);

  const naikMutation = useMutation({
    mutationFn: () =>
      kurikulumService.naikLevelSantri(santriId, {
        id_level_baru: Number(selectedLevelId),
        id_tahun_ajaran: activeTahun?.id_tahun_ajaran,
        alasan: alasan.trim() || undefined,
      }),
    onSuccess: () => {
      toast.success("Level hafalan santri berhasil diperbarui");
      setAlasan("");
      void queryClient.invalidateQueries({ queryKey: ["santri-riwayat-akademik", santriId] });
      void queryClient.invalidateQueries({ queryKey: ["santri-list"] });
    },
    onError: (err: unknown) => {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        "Gagal menaikkan level santri";
      toast.error(msg);
    },
  });

  return (
    <div className="space-y-4">
      <div className="rounded-lg border p-3.5 space-y-3 bg-muted/20">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <GraduationCap className="h-4 w-4 text-primary" />
          <span>Naikkan / Tetapkan Level Hafalan</span>
        </div>

        <div className="grid grid-cols-1 gap-3">
          <div className="space-y-1.5">
            <Label className="text-xs">Pilih Level Program</Label>
            <Select value={selectedLevelId} onValueChange={setSelectedLevelId}>
              <SelectTrigger className="h-9 text-xs">
                <SelectValue placeholder="Pilih level hafalan..." />
              </SelectTrigger>
              <SelectContent>
                {allLevels.map((lvl) => (
                  <SelectItem key={lvl.id_level} value={String(lvl.id_level)}>
                    {lvl.programName} — {lvl.nama_level} (Urutan {lvl.urutan})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs">Catatan / Alasan (opsional)</Label>
            <Input
              value={alasan}
              onChange={(e) => setAlasan(e.target.value)}
              placeholder="Contoh: Lulus evaluasi Juz 30"
              className="h-9 text-xs"
            />
          </div>

          <Button
            type="button"
            size="sm"
            disabled={!selectedLevelId || naikMutation.isPending}
            onClick={() => naikMutation.mutate()}
          >
            {naikMutation.isPending ? (
              <Loader2 className="h-3.5 w-3.5 mr-2 animate-spin" />
            ) : (
              <ArrowUpCircle className="h-3.5 w-3.5 mr-2" />
            )}
            Simpan Perubahan Level
          </Button>
        </div>
      </div>

      <div className="space-y-2">
        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
          Riwayat Level Akademik
        </p>
        {loadingRiwayat ? (
          <div className="py-4 text-center text-xs text-muted-foreground">Memuat riwayat...</div>
        ) : riwayat.length === 0 ? (
          <div className="py-4 text-center text-xs text-muted-foreground border rounded-md border-dashed">
            Belum ada riwayat perubahan level akademik.
          </div>
        ) : (
          <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
            {riwayat.map((item) => (
              <div key={item.id_riwayat} className="rounded-md border p-2.5 text-xs flex items-start justify-between gap-2">
                <div>
                  <div className="font-semibold text-foreground">
                    {item.level?.nama_level || `Level #${item.id_level ?? "-"}`}
                  </div>
                  {item.alasan && <p className="text-muted-foreground mt-0.5">{item.alasan}</p>}
                  {item.tahunAjaran?.nama && (
                    <p className="text-[10px] text-muted-foreground mt-0.5">TA {item.tahunAjaran.nama}</p>
                  )}
                </div>
                <div className="text-right shrink-0 space-y-1">
                  <Badge variant="outline" className="text-[10px]">
                    {item.status_akademik || "AKTIF"}
                  </Badge>
                  {item.tanggal_mulai && (
                    <div className="text-[10px] text-muted-foreground">
                      {format(new Date(item.tanggal_mulai), "dd/MM/yyyy")}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
