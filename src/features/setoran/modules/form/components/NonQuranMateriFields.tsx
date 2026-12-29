import type { UseFormReturn } from "react-hook-form";
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import type { JenisKontenSetoran } from "../../../types";

interface NonQuranMateriFieldsProps {
  form: UseFormReturn<any>;
  jenisKonten: JenisKontenSetoran;
}

export function NonQuranMateriFields({
  form,
  jenisKonten,
}: NonQuranMateriFieldsProps) {
  const isHadits = jenisKonten === "HADITS";
  const isMatan = jenisKonten === "MATAN";
  const isDoa = jenisKonten === "DOA_DZIKIR";

  return (
    <div className="space-y-4 rounded-xl border border-border bg-card p-4">
      <div className="text-xs font-semibold text-foreground">
        {isHadits
          ? "Materi Setoran Hadits"
          : isMatan
            ? "Materi Setoran Matan / Nazham"
            : isDoa
              ? "Materi Setoran Doa & Dzikir"
              : "Materi Setoran Kustom"}
      </div>

      <div className={`grid grid-cols-1 gap-4 ${isHadits ? "md:grid-cols-3" : "md:grid-cols-2"}`}>
        {(isHadits || isMatan) && (
          <FormField
            control={form.control}
            name="nama_kitab"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-xs font-medium">
                  {isHadits ? "Nama Kitab" : "Nama Kitab / Matan"}
                </FormLabel>
                <FormControl>
                  <Input
                    {...field}
                    value={field.value ?? ""}
                    placeholder={
                      isHadits ? "Contoh: Arbain Nawawi" : "Contoh: Tuhfatul Athfal"
                    }
                    className="h-9 text-sm"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        )}

        {isHadits && (
          <FormField
            control={form.control}
            name="nomor_hadits"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-xs font-medium">Nomor Hadits</FormLabel>
                <FormControl>
                  <Input
                    {...field}
                    value={field.value ?? ""}
                    placeholder="Contoh: 1 atau 1–3"
                    className="h-9 text-sm"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        )}

        <FormField
          control={form.control}
          name="judul_materi"
          render={({ field }) => (
            <FormItem className={isDoa || (!isHadits && !isMatan) ? "md:col-span-2" : ""}>
              <FormLabel className="text-xs font-medium">
                {isHadits
                  ? "Judul / Tema Hadits"
                  : isMatan
                    ? "Bab / Bait"
                    : isDoa
                      ? "Judul Doa / Dzikir"
                      : "Judul Materi"}
              </FormLabel>
              <FormControl>
                <Input
                  {...field}
                  value={field.value ?? ""}
                  placeholder={
                    isHadits
                      ? "Contoh: Amal Bergantung pada Niat"
                      : isMatan
                        ? "Contoh: Bait 1–10 (Ahkam Nun Sakinah)"
                        : isDoa
                          ? "Contoh: Doa Bangun Tidur"
                          : "Contoh: Ringkasan Materi Pekan Ini"
                  }
                  className="h-9 text-sm"
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      </div>
    </div>
  );
}
