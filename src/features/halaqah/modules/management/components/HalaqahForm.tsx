import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { AlertCircle, BookOpen, Loader2 } from "lucide-react";
import { halaqahManagementService } from "@/features/halaqah/api/halaqahManagementService";
import { halaqahApi } from "@/features/halaqah/api/halaqah.api";
import { sesiService } from "@/features/halaqah/api/sesiService";
import { type SesiHalaqah } from "@/types/domain/sesi-halaqah";
import { getErrorMessage } from "@/utils/error";
import { Checkbox } from "@/components/ui/checkbox";
import { Term } from "@/components/ui/Term";
import { useTerminology } from "@/hooks/useTerminology";
import { HalaqahMuhafizManager, type ManagedMuhafiz } from "@/features/halaqah/components";
import { JenisHalaqah, PeranMuhafiz } from "@/types/domain/enums";
import type { HalaqahMuhafizItem } from "@/types";

const halaqahSchema = z.object({
  name_halaqah: z.string().min(3, "Nama halaqah minimal 3 karakter"),
  jenis: z.enum(["TAHFIDZ", "BACAAN", "INTENSIF"]),
  id_sesis: z.array(z.number()).optional(),
});

type HalaqahFormValues = z.infer<typeof halaqahSchema>;

const JENIS_OPTIONS: Array<{ value: JenisHalaqah; label: string; desc: string }> = [
  { value: JenisHalaqah.TAHFIDZ, label: "Tahfidz", desc: "Fokus ziyadah & murajaah hafalan" },
  { value: JenisHalaqah.BACAAN, label: "Bacaan / Tahsin", desc: "Fokus makhraj, tajwid & kelancaran" },
  { value: JenisHalaqah.INTENSIF, label: "Intensif", desc: "Program akselerasi target tinggi" },
];

interface HalaqahFormProps {
  initialData?: {
    id_halaqah?: number;
    name_halaqah: string;
    jenis?: JenisHalaqah;
    id_muhafiz?: number;
    sesi_halaqahs?: Array<{ id_sesi: number; nama_sesi: string }>;
    muhafiz?: { id_user: number; name: string; email: string };
    muhafiz_list?: HalaqahMuhafizItem[];
  };
  onSuccess?: () => void;
}

export function HalaqahForm({ initialData, onSuccess }: HalaqahFormProps) {
  const labelHalaqah = useTerminology("HALAQAH");
  const labelMuhafiz = useTerminology("MUHAFIZ");

  const isEditMode = Boolean(initialData?.id_halaqah);

  const [sesiList, setSesiList] = useState<SesiHalaqah[]>([]);
  const [assignedMuhafiz, setAssignedMuhafiz] = useState<ManagedMuhafiz[]>([]);
  const [muhafizError, setMuhafizError] = useState<string | null>(null);

  const [isLoadingData, setIsLoadingData] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<HalaqahFormValues>({
    resolver: zodResolver(halaqahSchema),
    defaultValues: {
      name_halaqah: initialData?.name_halaqah || "",
      jenis: (initialData?.jenis as JenisHalaqah) || JenisHalaqah.TAHFIDZ,
      id_sesis: initialData?.sesi_halaqahs?.map((s) => s.id_sesi) || [],
    },
  });

  useEffect(() => {
    const loadRequiredData = async () => {
      try {
        const sList = await sesiService.getSesiHalaqah();
        setSesiList(sList.data || []);
      } catch (err) {
        console.error("Gagal mengambil data sesi:", err);
      } finally {
        setIsLoadingData(false);
      }
    };
    loadRequiredData();
  }, []);

  const selectedSesis = watch("id_sesis") || [];
  const selectedJenis = watch("jenis");

  const onSubmit = async (data: HalaqahFormValues) => {
    setError(null);
    setMuhafizError(null);

    if (!isEditMode && assignedMuhafiz.length === 0) {
      setMuhafizError(`Wajib memilih minimal 1 ${labelMuhafiz.toLowerCase()} (utama)`);
      return;
    }

    setIsSubmitting(true);

    try {
      if (initialData?.id_halaqah) {
        await halaqahManagementService.updateHalaqah(initialData.id_halaqah, {
          name_halaqah: data.name_halaqah,
          jenis: data.jenis as JenisHalaqah,
          id_sesis: data.id_sesis,
        });
        toast.success(`${labelHalaqah} diperbarui!`);
      } else {
        const primaryMuhafiz =
          assignedMuhafiz.find((m) => m.peran === PeranMuhafiz.UTAMA) || assignedMuhafiz[0];

        const createdRes = await halaqahManagementService.createHalaqah({
          name_halaqah: data.name_halaqah,
          id_muhafiz: primaryMuhafiz.id_user,
          jenis: data.jenis as JenisHalaqah,
          id_sesis: data.id_sesis,
        });

        const newHalaqahId = createdRes?.data?.id_halaqah;

        const failedAdditional: string[] = [];
        if (newHalaqahId) {
          const additionalMuhafiz = assignedMuhafiz.filter(
            (m) => m.id_user !== primaryMuhafiz.id_user
          );

          for (const m of additionalMuhafiz) {
            try {
              await halaqahApi.assignMuhafiz(newHalaqahId, {
                id_user: m.id_user,
                peran: m.peran,
              });
            } catch {
              failedAdditional.push(m.name || `#${m.id_user}`);
            }
          }
        }

        if (failedAdditional.length > 0) {
          toast.warning(
            `${labelHalaqah} dibuat, tetapi gagal menugaskan: ${failedAdditional.join(", ")}. Tambahkan lewat tab Tim ${labelMuhafiz}.`
          );
        } else {
          toast.success(`${labelHalaqah} berhasil dibuat!`);
        }
      }

      if (onSuccess) onSuccess();
    } catch (err) {
      setError(getErrorMessage(err, `Gagal menyimpan ${labelHalaqah.toLowerCase()}`));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <div className="space-y-2">
        <Label htmlFor="name_halaqah">
          Nama <Term code="HALAQAH" /> *
        </Label>
        <Input
          id="name_halaqah"
          {...register("name_halaqah")}
          placeholder={`Contoh: ${labelHalaqah} Al-Furqan`}
          disabled={isSubmitting}
        />
        {errors.name_halaqah && (
          <p className="text-xs text-destructive">{errors.name_halaqah.message}</p>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="jenis_halaqah">Jenis <Term code="HALAQAH" /></Label>
        <Select
          value={selectedJenis}
          onValueChange={(val) => setValue("jenis", val as "TAHFIDZ" | "BACAAN" | "INTENSIF")}
          disabled={isSubmitting}
        >
          <SelectTrigger id="jenis_halaqah">
            <SelectValue placeholder="Pilih jenis halaqah" />
          </SelectTrigger>
          <SelectContent>
            {JENIS_OPTIONS.map((opt) => (
              <SelectItem key={opt.value} value={opt.value}>
                <div className="flex flex-col">
                  <span className="font-medium">{opt.label}</span>
                  <span className="text-[11px] text-muted-foreground">{opt.desc}</span>
                </div>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Create mode only: inline assign initial muhafiz team */}
      {!isEditMode && (
        <div className="space-y-2 border-t pt-3">
          <HalaqahMuhafizManager
            value={assignedMuhafiz}
            onChange={setAssignedMuhafiz}
          />
          {muhafizError && (
            <p className="text-xs text-destructive">{muhafizError}</p>
          )}
        </div>
      )}

      {/* Sesi Halaqah Section */}
      <div className="space-y-2 border-t pt-3">
        <Label>
          Sesi <Term code="HALAQAH" /> <span className="text-xs text-muted-foreground font-normal">(opsional)</span>
        </Label>
        {isLoadingData ? (
          <div className="text-xs text-muted-foreground p-3 border rounded-md flex items-center gap-2">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            Memuat sesi...
          </div>
        ) : sesiList.length === 0 ? (
          <div className="text-xs text-muted-foreground p-3 border border-dashed rounded-md text-center">
            Belum ada sesi {labelHalaqah.toLowerCase()} yang tersedia.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 border rounded-md p-3 max-h-44 overflow-y-auto bg-muted/20">
            {sesiList.map((sesi) => {
              const checkboxId = `halaqah-sesi-${sesi.id_sesi}`;
              const isChecked = selectedSesis.includes(sesi.id_sesi);
              return (
                <label
                  key={sesi.id_sesi}
                  htmlFor={checkboxId}
                  className="flex flex-row items-start space-x-2.5 rounded-md border p-2.5 bg-background cursor-pointer hover:border-primary/40 transition-colors"
                >
                  <Checkbox
                    id={checkboxId}
                    checked={isChecked}
                    onCheckedChange={(checked) => {
                      const current = watch("id_sesis") || [];
                      if (checked) {
                        setValue("id_sesis", Array.from(new Set([...current, sesi.id_sesi])));
                      } else {
                        setValue("id_sesis", current.filter((id) => id !== sesi.id_sesi));
                      }
                    }}
                  />
                  <div className="space-y-0.5 leading-none min-w-0">
                    <span className="text-xs font-medium text-foreground block truncate">
                      {sesi.nama_sesi}
                    </span>
                    <span className="text-[11px] text-muted-foreground block">
                      {sesi.jam_mulai} - {sesi.jam_selesai}
                    </span>
                  </div>
                </label>
              );
            })}
          </div>
        )}
      </div>

      <Button type="submit" className="w-full mt-2 gap-2" disabled={isSubmitting || isLoadingData}>
        {isSubmitting ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Menyimpan...
          </>
        ) : (
          <>
            <BookOpen className="h-4 w-4" />
            {isEditMode ? `Perbarui ${labelHalaqah}` : `Buat ${labelHalaqah}`}
          </>
        )}
      </Button>
    </form>
  );
}
