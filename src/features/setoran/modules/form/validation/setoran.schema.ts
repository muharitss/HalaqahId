import * as z from "zod";
import { getSurahTotalAyat, getSurahNumberByName } from "@/utils/daftarSurah";
import type { JenisKontenSetoran } from "../../../types";

const numericRequired = (msg: string) =>
  z.preprocess((val) => {
    if (val === "" || val === undefined || val === null) return undefined;
    const n = Number(val);
    return isNaN(n) ? undefined : n;
  }, z.number({ message: msg }).min(1, msg));

const numericOptional = () =>
  z.preprocess((val) => {
    if (val === "" || val === undefined || val === null) return undefined;
    const n = Number(val);
    return isNaN(n) ? undefined : n;
  }, z.number().min(0, "Nilai tidak boleh negatif").optional());

function buildCustomFieldsShape(
  customFields: Array<{
    id: string;
    type: string;
    label: string;
    required?: boolean;
    options?: string[];
  }>
) {
  const customFieldsSchema: Record<string, z.ZodTypeAny> = {};

  customFields.forEach((field) => {
    let fieldSchema: z.ZodTypeAny = z.any();

    if (field.type === "text") {
      fieldSchema = z.string();
      if (field.required) {
        fieldSchema = (fieldSchema as z.ZodString).min(
          1,
          `Field "${field.label}" wajib diisi`
        );
      } else {
        fieldSchema = fieldSchema.optional().nullable();
      }
    } else if (field.type === "number") {
      fieldSchema = z.preprocess(
        (val) => {
          if (val === "" || val === undefined || val === null) return undefined;
          const n = Number(val);
          return isNaN(n) ? undefined : n;
        },
        field.required
          ? z.number({ message: `Field "${field.label}" wajib diisi angka` })
          : z.number().optional().nullable()
      );
    } else if (field.type === "select") {
      fieldSchema = z.string();
      if (field.required) {
        fieldSchema = (fieldSchema as z.ZodString).min(
          1,
          `Field "${field.label}" wajib dipilih`
        );
      } else {
        fieldSchema = fieldSchema.optional().nullable();
      }
    } else if (field.type === "boolean") {
      fieldSchema = z.boolean();
      if (field.required) {
        fieldSchema = fieldSchema.refine((val) => val === true, {
          message: `Field "${field.label}" wajib dicentang`,
        });
      } else {
        fieldSchema = fieldSchema.optional().nullable();
      }
    }

    customFieldsSchema[field.id] = fieldSchema;
  });

  return customFieldsSchema;
}

const baseObjectFields = {
  id_santri: numericRequired("Santri wajib dipilih"),
  id_sesi: numericOptional(),
  juz: z.preprocess((val) => {
    if (val === "" || val === undefined || val === null) return undefined;
    const n = Number(val);
    return isNaN(n) ? undefined : n;
  }, z.number().min(1, "Juz minimal 1").max(30, "Juz maksimal 30").optional()),
  surat_mulai: z.string().optional(),
  ayat_mulai: numericOptional(),
  surat_selesai: z.string().optional(),
  ayat_selesai: numericOptional(),
  nama_kitab: z.string().optional(),
  nomor_hadits: z.string().optional(),
  judul_materi: z.string().optional(),
  id_kategori: numericRequired("Kategori setoran wajib dipilih"),
  tanggal_setoran: z.string().min(1, "Tanggal setoran wajib dipilih"),
  taqwim: numericOptional(),
  keterangan: z.string().optional(),
};

function refineByJenisKonten(
  data: any,
  ctx: z.RefinementCtx,
  jenisKonten: JenisKontenSetoran
) {
  if (jenisKonten === "QURAN") {
    if (!data.juz || data.juz < 1 || data.juz > 30) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Juz wajib dipilih (1–30)",
        path: ["juz"],
      });
    }
    if (!data.surat_mulai) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Surah awal wajib dipilih",
        path: ["surat_mulai"],
      });
    }
    if (!data.surat_selesai) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Surah akhir wajib dipilih",
        path: ["surat_selesai"],
      });
    }
    if (typeof data.ayat_mulai !== "number" || data.ayat_mulai < 1) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Ayat awal minimal 1",
        path: ["ayat_mulai"],
      });
    }
    if (typeof data.ayat_selesai !== "number" || data.ayat_selesai < 1) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Ayat akhir minimal 1",
        path: ["ayat_selesai"],
      });
    }

    if (data.surat_mulai && typeof data.ayat_mulai === "number") {
      const maxAyatMulai = getSurahTotalAyat(data.surat_mulai);
      if (data.ayat_mulai > maxAyatMulai) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Ayat awal (${data.ayat_mulai}) melebihi total ayat Surah ${data.surat_mulai} (maksimal ${maxAyatMulai} ayat)`,
          path: ["ayat_mulai"],
        });
      }
    }

    if (data.surat_selesai && typeof data.ayat_selesai === "number") {
      const maxAyatSelesai = getSurahTotalAyat(data.surat_selesai);
      if (data.ayat_selesai > maxAyatSelesai) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Ayat akhir (${data.ayat_selesai}) melebihi total ayat Surah ${data.surat_selesai} (maksimal ${maxAyatSelesai} ayat)`,
          path: ["ayat_selesai"],
        });
      }
    }

    if (data.surat_mulai && data.surat_selesai) {
      const startSurahNum = getSurahNumberByName(data.surat_mulai);
      const endSurahNum = getSurahNumberByName(data.surat_selesai);
      if (startSurahNum !== null && endSurahNum !== null) {
        if (endSurahNum < startSurahNum) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: `Surah akhir (${data.surat_selesai}) tidak boleh mendahului surah awal (${data.surat_mulai}) dalam urutan mushaf`,
            path: ["surat_selesai"],
          });
        } else if (
          startSurahNum === endSurahNum &&
          typeof data.ayat_mulai === "number" &&
          typeof data.ayat_selesai === "number" &&
          data.ayat_selesai < data.ayat_mulai
        ) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: `Ayat akhir (${data.ayat_selesai}) tidak boleh lebih kecil dari ayat awal (${data.ayat_mulai}) pada surah yang sama`,
            path: ["ayat_selesai"],
          });
        }
      }
    }
    return;
  }

  if (jenisKonten === "HADITS") {
    if (
      !data.nama_kitab?.trim() &&
      !data.nomor_hadits?.trim() &&
      !data.judul_materi?.trim() &&
      !data.keterangan?.trim()
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Nama kitab atau nomor hadits wajib diisi untuk setoran Hadits",
        path: ["nama_kitab"],
      });
    }
    return;
  }

  // DOA_DZIKIR, MATAN, CUSTOM
  if (!data.judul_materi?.trim() && !data.keterangan?.trim()) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Judul materi atau keterangan setoran wajib diisi",
      path: ["judul_materi"],
    });
  }
}

export const setoranBaseSchema = z
  .object(baseObjectFields)
  .superRefine((data, ctx) => refineByJenisKonten(data, ctx, "QURAN"));

export type SetoranFormFields = z.infer<typeof setoranBaseSchema>;

export function buildDynamicSchema(
  customFields: Array<{
    id: string;
    type: string;
    label: string;
    required?: boolean;
    options?: string[];
  }>,
  jenisKonten: JenisKontenSetoran = "QURAN"
) {
  const customFieldsSchema = buildCustomFieldsShape(customFields);

  return z
    .object({
      ...baseObjectFields,
      custom_values: z.object(customFieldsSchema).optional(),
      nilai_kriteria: z.record(z.string(), z.number()).optional(),
    })
    .superRefine((data, ctx) => refineByJenisKonten(data, ctx, jenisKonten));
}
