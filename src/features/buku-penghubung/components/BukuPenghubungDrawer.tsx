import { useEffect, useState } from "react";
import { Loader2, MessageCircle, Save, Trash2 } from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { BukuStudentRow, QuickTagOption } from "../types";
import { useBukuMutations, useBukuSantriDetail } from "../hooks/useBukuPenghubung";
import { toggleQuickTagSelection } from "../utils/bukuPenghubungUtils";
import { TagAdabChip } from "./TagAdabChip";

interface BukuPenghubungDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  student: BukuStudentRow | null;
  quickTags: QuickTagOption[];
  onOpenKabarWali: (student: BukuStudentRow) => void;
}

export function BukuPenghubungDrawer({
  open,
  onOpenChange,
  student,
  quickTags,
  onOpenKabarWali,
}: BukuPenghubungDrawerProps) {
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [catatan, setCatatan] = useState("");
  const [includeWeeklyWa, setIncludeWeeklyWa] = useState(true);

  const detailQuery = useBukuSantriDetail(student?.id_santri ?? null, open);
  const { createNote, deleteNote } = useBukuMutations();

  useEffect(() => {
    if (open && student) {
      setSelectedTags([]);
      setCatatan("");
      setIncludeWeeklyWa(true);
    }
  }, [open, student?.id_santri, student]);

  const handleToggleTag = (label: string) => {
    const res = toggleQuickTagSelection(selectedTags, label, 3);
    if (!res.limitReached) {
      setSelectedTags(res.next);
    }
  };

  const handleSave = async () => {
    if (!student) return;
    if (selectedTags.length === 0 && !catatan.trim()) return;
    await createNote.mutateAsync({
      id_santri: student.id_santri,
      quick_tags: selectedTags,
      catatan: catatan.trim() || null,
      include_in_weekly_wa: includeWeeklyWa,
    });
    setSelectedTags([]);
    setCatatan("");
  };

  const wali = student?.primary_wali ?? null;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full sm:max-w-[420px] p-0 flex flex-col">
        <SheetHeader className="px-5 pt-5 pb-3 border-b border-border">
          <SheetTitle className="text-lg font-semibold text-foreground">
            {student?.nama_santri || "Detail Santri"}
          </SheetTitle>
          <SheetDescription className="text-xs">
            {wali
              ? `Wali: ${wali.nama_wali} · ${wali.wa_opt_in ? "WA Opt-In" : "Manual WA"}`
              : "Data wali belum dilengkapi"}
          </SheetDescription>
        </SheetHeader>

        <ScrollArea className="flex-1">
          <div className="p-5 space-y-5">
            {student ? (
              <Button
                type="button"
                variant="outline"
                className="w-full gap-2"
                onClick={() => onOpenKabarWali(student)}
              >
                <MessageCircle className="h-4 w-4 text-[#336400]" />
                Buka Kabar Wali WA
              </Button>
            ) : null}

            {/* Quick Tags */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-muted-foreground">
                  Quick Tags Adab (maks 3 dipilih)
                </span>
                <span className="text-xs text-muted-foreground tabular-nums">
                  {selectedTags.length}/3
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {quickTags.map((tag) => {
                  const selected = selectedTags.includes(tag.label);
                  const isPos = tag.tone === "POSITIF";
                  return (
                    <Button
                      key={tag.label}
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleToggleTag(tag.label)}
                      className={cn(
                        "h-8 rounded-full px-3 text-xs font-medium transition-colors",
                        selected
                          ? isPos
                            ? "bg-[#e2f6d4] text-[#336400] border-[#336400]/50 hover:bg-[#d8f0c8]"
                            : "bg-[#fef3c7] text-[#92400e] border-[#92400e]/40 hover:bg-[#fde68a]"
                          : "bg-card text-muted-foreground border-border hover:bg-muted/50"
                      )}
                    >
                      {tag.label}
                    </Button>
                  );
                })}
              </div>
            </div>

            {/* Note Input */}
            <div className="space-y-1.5">
              <span className="text-xs font-medium text-muted-foreground">
                Catatan Singkat untuk Wali
              </span>
              <Textarea
                rows={4}
                value={catatan}
                onChange={(e) => setCatatan(e.target.value.slice(0, 280))}
                placeholder="Contoh: Ananda tenang saat menyimak teman. Perlu diulang ayat 28–32 di rumah"
                className="text-sm leading-relaxed bg-muted/20"
              />
              <div className="text-right text-xs text-muted-foreground tabular-nums">
                {catatan.length} / 280 karakter
              </div>
            </div>

            {/* Include in Weekly WA */}
            <div className="rounded-lg border border-border bg-muted/30 p-3 flex items-center justify-between gap-3">
              <span className="text-xs font-medium text-foreground">
                Sertakan ke rekap WA Jumat sore
              </span>
              <Switch
                checked={includeWeeklyWa}
                aria-label="Sertakan ke rekap WA Jumat sore"
                onCheckedChange={setIncludeWeeklyWa}
              />
            </div>

            <Button
              type="button"
              className="w-full h-10 gap-2"
              disabled={createNote.isPending || (selectedTags.length === 0 && !catatan.trim())}
              onClick={() => void handleSave()}
            >
              {createNote.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              Simpan Catatan
            </Button>

            {/* Recent Timeline */}
            <div className="pt-4 border-t border-border space-y-2.5">
              <h4 className="text-sm font-semibold text-foreground">Riwayat Terbaru</h4>
              {detailQuery.isLoading ? (
                <div className="text-xs text-muted-foreground py-3">Memuat riwayat...</div>
              ) : (detailQuery.data?.timeline || []).length === 0 ? (
                <div className="rounded-lg border border-dashed border-border p-4 text-center text-xs text-muted-foreground">
                  Belum ada catatan adab atau simakan rumah untuk santri ini.
                </div>
              ) : (
                <div className="space-y-2">
                  {(detailQuery.data?.timeline || []).slice(0, 6).map((item) => (
                    <div
                      key={item.id}
                      className={cn(
                        "rounded-lg border p-3 space-y-1.5",
                        item.kind === "WALI_CHECKIN"
                          ? "bg-[#e2f6d4]/45 border-[#cceab8]"
                          : "bg-muted/20 border-border"
                      )}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div
                            className={cn(
                              "text-xs font-semibold truncate",
                              item.kind === "WALI_CHECKIN" ? "text-[#336400]" : "text-foreground"
                            )}
                          >
                            {item.title}
                          </div>
                          <div className="text-xs text-muted-foreground tabular-nums">
                            {new Intl.DateTimeFormat("id-ID", {
                              day: "2-digit",
                              month: "short",
                              hour: "2-digit",
                              minute: "2-digit",
                            }).format(new Date(item.created_at))}{" "}
                            · {item.subtitle}
                          </div>
                        </div>
                        {item.kind === "MUHAFIZ_NOTE" ? (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="h-7 w-7 p-0 text-muted-foreground hover:text-destructive"
                            aria-label="Hapus catatan"
                            onClick={() => deleteNote.mutate(item.raw_id)}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        ) : (
                          <Badge variant="outline" className="text-xs bg-card text-[#336400] border-[#cceab8]">
                            Wali
                          </Badge>
                        )}
                      </div>
                      {item.quick_tags.length > 0 ? (
                        <div className="flex flex-wrap gap-1.5">
                          {item.quick_tags.map((t) => (
                            <TagAdabChip key={t} label={t} catalog={quickTags} />
                          ))}
                        </div>
                      ) : null}
                      {item.catatan ? (
                        <p className="text-xs text-foreground/90 leading-relaxed">{item.catatan}</p>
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
