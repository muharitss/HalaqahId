import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Plus, Trash2, ArrowUp, ArrowDown, CheckCircle2, AlertCircle } from "lucide-react";
import type { KriteriaItemFormValues } from "../validation/rubrik.schema";

interface KriteriaEditorProps {
  kriteria: KriteriaItemFormValues[];
  onChange: (items: KriteriaItemFormValues[]) => void;
  error?: string;
}

export function KriteriaEditor({ kriteria, onChange, error }: KriteriaEditorProps) {
  const totalBobot = kriteria.reduce((sum, item) => sum + (Number(item.bobot) || 0), 0);
  const roundedTotal = Number(totalBobot.toFixed(2));
  const isBobotValid = Math.abs(totalBobot - 100) <= 0.001;
  const diffBobot = Number(Math.abs(100 - totalBobot).toFixed(2));

  const handleAdd = () => {
    const nextUrutan = kriteria.length + 1;
    const remainingBobot = Math.max(0, 100 - totalBobot);
    onChange([
      ...kriteria,
      {
        nama: "",
        bobot: remainingBobot > 0 ? remainingBobot : 10,
        skala_min: 1,
        skala_max: 4,
        urutan: nextUrutan,
      },
    ]);
  };

  const handleRemove = (index: number) => {
    const next = kriteria.filter((_, i) => i !== index);
    onChange(next.map((item, idx) => ({ ...item, urutan: idx + 1 })));
  };

  const handleChange = (index: number, field: keyof KriteriaItemFormValues, value: unknown) => {
    const next = [...kriteria];
    next[index] = { ...next[index], [field]: value };
    onChange(next);
  };

  const handleMove = (index: number, direction: "up" | "down") => {
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= kriteria.length) return;

    const next = [...kriteria];
    const [moved] = next.splice(index, 1);
    next.splice(targetIndex, 0, moved);
    onChange(next.map((item, idx) => ({ ...item, urutan: idx + 1 })));
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <Label className="text-sm font-semibold">Daftar Kriteria Penilaian</Label>
          <p className="text-xs text-muted-foreground">
            Tentukan kriteria, skala penilaian, dan bobot (total wajib 100%)
          </p>
        </div>

        <div className="flex items-center gap-2">
          {isBobotValid ? (
            <Badge
              variant="outline"
              className="rounded-full bg-sidebar-accent text-sidebar-accent-foreground border-transparent gap-1 text-xs font-medium px-2.5 py-0.5 tabular-nums"
            >
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              Total Bobot: 100%
            </Badge>
          ) : (
            <Badge
              variant="destructive"
              className="rounded-full gap-1 text-xs font-medium px-2.5 py-0.5 tabular-nums"
            >
              <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
              Total Bobot: {roundedTotal}% {totalBobot < 100 ? `(Kurang ${diffBobot}%)` : `(Lebih ${diffBobot}%)`}
            </Badge>
          )}

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleAdd}
            className="h-8 gap-1 text-xs"
          >
            <Plus className="h-3.5 w-3.5" />
            Tambah Kriteria
          </Button>
        </div>
      </div>

      {error && (
        <div className="text-xs text-destructive font-medium flex items-center gap-1.5 p-2 bg-destructive/10 rounded-md">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {kriteria.length === 0 ? (
        <div className="p-6 border border-dashed rounded-lg text-center space-y-2">
          <p className="text-sm text-muted-foreground">Belum ada kriteria penilaian yang ditambahkan.</p>
          <Button type="button" variant="secondary" size="sm" onClick={handleAdd} className="gap-1 text-xs">
            <Plus className="h-3.5 w-3.5" />
            Tambah Kriteria Pertama
          </Button>
        </div>
      ) : (
        <div className="space-y-2 max-h-[360px] overflow-y-auto pr-1">
          {kriteria.map((item, index) => (
            <div
              key={index}
              className="p-3 border border-border rounded-lg bg-card space-y-2 transition-colors"
            >
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-muted-foreground w-6 text-center tabular-nums">
                  #{index + 1}
                </span>

                <div className="flex-1">
                  <Input
                    aria-label={`Nama kriteria ${index + 1}`}
                    placeholder="Nama Kriteria (misal: Tajwid, Kelancaran, Makhraj)"
                    value={item.nama}
                    onChange={(e) => handleChange(index, "nama", e.target.value)}
                    className="h-8 text-xs"
                  />
                </div>

                <div className="w-24">
                  <div className="relative">
                    <Input
                      type="number"
                      aria-label={`Bobot kriteria ${index + 1} dalam persen`}
                      min={0.01}
                      max={100}
                      step="any"
                      placeholder="Bobot"
                      value={item.bobot || ""}
                      onChange={(e) => handleChange(index, "bobot", Number(e.target.value))}
                      className="h-8 text-xs pr-6 tabular-nums"
                    />
                    <span className="absolute right-2 top-2 text-[11px] text-muted-foreground">%</span>
                  </div>
                </div>

                <div className="flex items-center gap-1">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7"
                    disabled={index === 0}
                    onClick={() => handleMove(index, "up")}
                    aria-label={`Pindahkan kriteria ${index + 1} ke atas`}
                    title="Pindah ke atas"
                  >
                    <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7"
                    disabled={index === kriteria.length - 1}
                    onClick={() => handleMove(index, "down")}
                    aria-label={`Pindahkan kriteria ${index + 1} ke bawah`}
                    title="Pindah ke bawah"
                  >
                    <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 text-destructive hover:bg-destructive/10"
                    onClick={() => handleRemove(index)}
                    aria-label={`Hapus kriteria ${index + 1}`}
                    title="Hapus kriteria"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </Button>
                </div>
              </div>

              {/* Skala Min & Max */}
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pl-8 text-xs text-muted-foreground">
                <div className="flex items-center gap-1.5">
                  <span>Skala Nilai:</span>
                  <Input
                    type="number"
                    aria-label={`Skala minimum kriteria ${index + 1}`}
                    min={0}
                    max={100}
                    value={item.skala_min}
                    onChange={(e) => handleChange(index, "skala_min", Number(e.target.value))}
                    className="h-7 w-14 text-center text-xs px-1 tabular-nums"
                  />
                  <span>s.d.</span>
                  <Input
                    type="number"
                    aria-label={`Skala maksimum kriteria ${index + 1}`}
                    min={1}
                    max={100}
                    value={item.skala_max}
                    onChange={(e) => handleChange(index, "skala_max", Number(e.target.value))}
                    className="h-7 w-14 text-center text-xs px-1 tabular-nums"
                  />
                </div>
                <span className="text-[11px] italic">
                  (Contoh: skala 1-4 untuk nilai 1, 2, 3, 4 atau skala 0-100)
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
