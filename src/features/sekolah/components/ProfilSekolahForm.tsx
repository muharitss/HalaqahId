import { useEffect, useState } from "react";
import { useForm, type FieldErrors } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { type Sekolah, type UpdateSekolahRequest, JENIS_LEMBAGA_OPTIONS } from "@/types/domain/sekolah";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Save, Building2, MapPin, Users, BookOpen } from "lucide-react";
import { ImageUploadField } from "@/components/ui/ImageUploadField";
import { toast } from "sonner";
import {
  profilSekolahSchema,
  type ProfilSekolahFormValues,
  type ProfilSekolahTab,
  JENIS_LEMBAGA_NONE_VALUE,
  buildProfilSekolahDefaultValues,
  normalizeProfilSekolahPayload,
  getFirstErrorTab,
} from "../utils/sekolah.utils";

interface ProfilSekolahFormProps {
  sekolah: Sekolah;
  onSubmit: (data: UpdateSekolahRequest) => Promise<boolean>;
  saving: boolean;
  onSuccess?: () => void;
}

export const ProfilSekolahForm = ({ sekolah, onSubmit, saving, onSuccess }: ProfilSekolahFormProps) => {
  const [activeTab, setActiveTab] = useState<ProfilSekolahTab>("identitas");
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);
  const [isUploadingPimpinan, setIsUploadingPimpinan] = useState(false);
  const isUploadingAny = isUploadingLogo || isUploadingPimpinan;

  const form = useForm<ProfilSekolahFormValues>({
    resolver: zodResolver(profilSekolahSchema),
    defaultValues: buildProfilSekolahDefaultValues(sekolah),
  });

  useEffect(() => {
    if (!form.formState.isDirty) {
      form.reset(buildProfilSekolahDefaultValues(sekolah));
    }
  }, [sekolah, form]);

  const handleSubmit = async (values: ProfilSekolahFormValues) => {
    if (isUploadingAny) return;
    const payload = normalizeProfilSekolahPayload(values);
    const success = await onSubmit(payload);
    if (success && onSuccess) {
      onSuccess();
    }
  };

  const handleInvalid = (errors: FieldErrors<ProfilSekolahFormValues>) => {
    setActiveTab(getFirstErrorTab(errors as Record<string, unknown>));
    toast.error("Mohon periksa kembali field yang belum valid");
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(handleSubmit, handleInvalid)} className="space-y-5">
        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as ProfilSekolahTab)}>
          <TabsList className="grid w-full grid-cols-4 mb-4">
            <TabsTrigger value="identitas" className="flex items-center gap-1.5 text-xs">
              <Building2 className="w-3.5 h-3.5" /> Umum
            </TabsTrigger>
            <TabsTrigger value="lokasi" className="flex items-center gap-1.5 text-xs">
              <MapPin className="w-3.5 h-3.5" /> Lokasi
            </TabsTrigger>
            <TabsTrigger value="pimpinan" className="flex items-center gap-1.5 text-xs">
              <Users className="w-3.5 h-3.5" /> Pimpinan
            </TabsTrigger>
            <TabsTrigger value="profil" className="flex items-center gap-1.5 text-xs">
              <BookOpen className="w-3.5 h-3.5" /> Profil
            </TabsTrigger>
          </TabsList>

          {/* Tab: Identitas Umum */}
          <TabsContent value="identitas" className="space-y-4">
            <FormField control={form.control} name="nama_sekolah" render={({ field }) => (
              <FormItem>
                <FormLabel>Nama Sekolah <span className="text-destructive">*</span></FormLabel>
                <FormControl><Input placeholder="Pesantren Darul Quran" {...field} /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
            <FormField control={form.control} name="nama_singkat" render={({ field }) => (
              <FormItem>
                <FormLabel>Nama Singkat / Singkatan</FormLabel>
                <FormControl><Input placeholder="Darqu" {...field} /></FormControl>
                <FormDescription>Digunakan di badge dan laporan PDF</FormDescription>
                <FormMessage />
              </FormItem>
            )} />
            <FormField control={form.control} name="email" render={({ field }) => (
              <FormItem>
                <FormLabel>Email Sekolah <span className="text-destructive">*</span></FormLabel>
                <FormControl><Input type="email" placeholder="admin@sekolah.sch.id" {...field} /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
            <div className="grid grid-cols-2 gap-4">
              <FormField control={form.control} name="no_telepon" render={({ field }) => (
                <FormItem>
                  <FormLabel>No. Telepon</FormLabel>
                  <FormControl><Input placeholder="+62-21-123456" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="whatsapp" render={({ field }) => (
                <FormItem>
                  <FormLabel>WhatsApp</FormLabel>
                  <FormControl><Input placeholder="+628123456789" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
            </div>
            <FormField control={form.control} name="logo_url" render={({ field }) => (
              <FormItem>
                <FormControl>
                  <ImageUploadField
                    label="Logo Sekolah"
                    description="Logo akan digunakan di halaman profil dan laporan PDF"
                    value={field.value ?? ""}
                    onChange={field.onChange}
                    folder="halaqahid/logos"
                    onUploadingChange={setIsUploadingLogo}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )} />
          </TabsContent>

          {/* Tab: Lokasi */}
          <TabsContent value="lokasi" className="space-y-4">
            <FormField control={form.control} name="alamat" render={({ field }) => (
              <FormItem>
                <FormLabel>Alamat Jalan</FormLabel>
                <FormControl><Textarea placeholder="Jl. Merdeka No. 10, RT 01/RW 02" className="resize-none h-20" {...field} /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
            <div className="grid grid-cols-2 gap-4">
              <FormField control={form.control} name="kelurahan" render={({ field }) => (
                <FormItem>
                  <FormLabel>Kelurahan / Desa</FormLabel>
                  <FormControl><Input placeholder="Kelurahan Merdeka" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="kecamatan" render={({ field }) => (
                <FormItem>
                  <FormLabel>Kecamatan</FormLabel>
                  <FormControl><Input placeholder="Kec. Kota" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <FormField control={form.control} name="kota" render={({ field }) => (
                <FormItem>
                  <FormLabel>Kota / Kabupaten</FormLabel>
                  <FormControl><Input placeholder="Kota Bandung" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="provinsi" render={({ field }) => (
                <FormItem>
                  <FormLabel>Provinsi</FormLabel>
                  <FormControl><Input placeholder="Jawa Barat" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <FormField control={form.control} name="kode_pos" render={({ field }) => (
                <FormItem>
                  <FormLabel>Kode Pos</FormLabel>
                  <FormControl><Input placeholder="40111" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="negara" render={({ field }) => (
                <FormItem>
                  <FormLabel>Negara</FormLabel>
                  <FormControl><Input placeholder="Indonesia" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
            </div>
          </TabsContent>

          {/* Tab: Pimpinan */}
          <TabsContent value="pimpinan" className="space-y-4">
            <FormField control={form.control} name="kepala_sekolah" render={({ field }) => (
              <FormItem>
                <FormLabel>Nama Kepala Sekolah / Mudir</FormLabel>
                <FormControl><Input placeholder="Ust. Ahmad Fauzi, M.Pd" {...field} /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
            <FormField control={form.control} name="jabatan_kepala" render={({ field }) => (
              <FormItem>
                <FormLabel>Jabatan</FormLabel>
                <FormControl><Input placeholder="Mudir Ma'had / Kepala Sekolah" {...field} /></FormControl>
                <FormDescription>Sesuaikan dengan nomenklatur lembaga Anda</FormDescription>
                <FormMessage />
              </FormItem>
            )} />
            <FormField control={form.control} name="foto_kepala_url" render={({ field }) => (
              <FormItem>
                <FormControl>
                  <ImageUploadField
                    label="Foto Pimpinan"
                    description="Foto kepala sekolah / mudir yang ditampilkan di profil"
                    value={field.value ?? ""}
                    onChange={field.onChange}
                    folder="halaqahid/pimpinan"
                    onUploadingChange={setIsUploadingPimpinan}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )} />
          </TabsContent>

          {/* Tab: Profil Lembaga */}
          <TabsContent value="profil" className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <FormField control={form.control} name="jenis_lembaga" render={({ field }) => (
                <FormItem>
                  <FormLabel>Jenis Lembaga</FormLabel>
                  <Select
                    value={field.value || undefined}
                    onValueChange={(val) =>
                      field.onChange(val === JENIS_LEMBAGA_NONE_VALUE ? "" : val)
                    }
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Pilih jenis..." />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value={JENIS_LEMBAGA_NONE_VALUE}>Tidak dipilih</SelectItem>
                      {JENIS_LEMBAGA_OPTIONS.map((opt) => (
                        <SelectItem key={opt.value} value={opt.value}>
                          {opt.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="jenjang" render={({ field }) => (
                <FormItem>
                  <FormLabel>Jenjang Pendidikan</FormLabel>
                  <FormControl><Input placeholder="SD/MI, SMP/MTs, SMA/MA" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
            </div>
            <FormField control={form.control} name="deskripsi" render={({ field }) => (
              <FormItem>
                <FormLabel>Deskripsi Singkat</FormLabel>
                <FormControl><Textarea placeholder="Selamat datang di Pesantren Darul Quran, lembaga tahfidz terpadu yang berdedikasi..." className="resize-none h-20" {...field} /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
            <FormField control={form.control} name="visi" render={({ field }) => (
              <FormItem>
                <FormLabel>Visi</FormLabel>
                <FormControl><Textarea placeholder="Menjadi lembaga tahfidz Al-Quran yang..." className="resize-none h-16" {...field} /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
            <FormField control={form.control} name="misi" render={({ field }) => (
              <FormItem>
                <FormLabel>Misi</FormLabel>
                <FormControl><Textarea placeholder="1. Menyelenggarakan pendidikan tahfidz..&#10;2. Membentuk akhlak mulia..." className="resize-none h-20" {...field} /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
          </TabsContent>
        </Tabs>

        <div className="flex justify-end pt-2">
          <Button type="submit" disabled={saving || isUploadingAny}>
            {saving && <span className="w-4 h-4 mr-2 border-2 border-t-transparent border-white rounded-full animate-spin"></span>}
            {!saving && <Save className="w-4 h-4 mr-2" />}
            {isUploadingAny ? "Mengunggah gambar..." : "Simpan Perubahan"}
          </Button>
        </div>
      </form>
    </Form>
  );
};
