import React, { useState, useEffect } from "react";
import { Plus, Trash2, Quote, User, AlertCircle, Loader2 } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { landingService } from "@/features/landing/api";

interface Testimonial {
  id: string;
  name: string;
  role: string;
  quote: string;
}

interface TestimonialSectionMeta {
  title: string;
  subtitle: string;
  is_active: boolean;
  order: number;
}

const DEFAULT_SECTION_META: TestimonialSectionMeta = {
  title: "TESTIMONI PENGGUNA",
  subtitle: "Apa Kata Mereka yang Telah Menggunakan HalaqahId?",
  is_active: false,
  order: 6,
};

export function TestimonialsCard() {
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  const [sectionMeta, setSectionMeta] = useState<TestimonialSectionMeta>(DEFAULT_SECTION_META);
  const [name, setName] = useState("");
  const [role, setRole] = useState("");
  const [quote, setQuote] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchTestimonials();
  }, []);

  const fetchTestimonials = async () => {
    setLoading(true);
    try {
      const res = await landingService.getAdminSections();
      if (res && res.success) {
        const sections = res.data;
        const testimonialsSec = sections.find((s: any) => s.section_key === "testimonials");
        if (testimonialsSec) {
          setSectionMeta({
            title: testimonialsSec.title || DEFAULT_SECTION_META.title,
            subtitle: testimonialsSec.subtitle || DEFAULT_SECTION_META.subtitle,
            is_active:
              typeof testimonialsSec.is_active === "boolean"
                ? testimonialsSec.is_active
                : DEFAULT_SECTION_META.is_active,
            order:
              typeof testimonialsSec.order === "number"
                ? testimonialsSec.order
                : DEFAULT_SECTION_META.order,
          });
          setTestimonials(Array.isArray(testimonialsSec.content) ? testimonialsSec.content : []);
        } else {
          setSectionMeta(DEFAULT_SECTION_META);
          setTestimonials([]);
        }
      }
    } catch (e) {
      console.error("Gagal load testimoni dari DB:", e);
      toast.error("Gagal memuat testimoni dari database server.");
    } finally {
      setLoading(false);
    }
  };

  const saveToBackend = async (data: Testimonial[], nextIsActive = sectionMeta.is_active) => {
    try {
      await landingService.updateAdminSection("testimonials", {
        title: sectionMeta.title,
        subtitle: sectionMeta.subtitle,
        content: data,
        is_active: nextIsActive,
        order: sectionMeta.order,
      });
      setTestimonials(data);
      setSectionMeta((prev) => ({ ...prev, is_active: nextIsActive }));
    } catch (e) {
      console.error("Gagal menyimpan testimoni ke backend:", e);
      throw e;
    }
  };

  const handleToggleActive = async (checked: boolean) => {
    setSaving(true);
    try {
      await saveToBackend(testimonials, checked);
      toast.success(
        checked
          ? "Seksi testimoni ditampilkan di halaman utama."
          : "Seksi testimoni disembunyikan dari halaman utama."
      );
    } catch {
      toast.error("Gagal mengubah status visibilitas testimoni.");
    } finally {
      setSaving(false);
    }
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !role.trim() || !quote.trim()) {
      toast.error("Semua field harus diisi.");
      return;
    }

    setSaving(true);
    try {
      const newTestimonial: Testimonial = {
        id: Date.now().toString(),
        name: name.trim(),
        role: role.trim(),
        quote: quote.trim(),
      };

      const updated = [...testimonials, newTestimonial];
      await saveToBackend(updated);
      
      // Reset form
      setName("");
      setRole("");
      setQuote("");
      toast.success("Testimoni baru berhasil disimpan ke database!");
    } catch (e) {
      toast.error("Gagal menyimpan testimoni baru.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    setSaving(true);
    try {
      const updated = testimonials.filter((t) => t.id !== id);
      await saveToBackend(updated);
      toast.success("Testimoni berhasil dihapus dari database.");
    } catch (e) {
      toast.error("Gagal menghapus testimoni.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[250px] space-y-3">
        <Loader2 className="h-7 w-7 animate-spin text-primary" />
        <p className="text-xs text-muted-foreground">Memuat data dari database...</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
      
      {/* Form Tambah Testimoni */}
      <div className="lg:col-span-5">
        <Card className="shadow-sm">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Plus className="h-4.5 w-4.5 text-primary" />
              <span>Tambah Testimoni Baru</span>
            </CardTitle>
            <CardDescription className="text-xs">
              Isi data testimoni untuk disimpan di database server.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleAdd} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name" className="text-xs">Nama Lengkap</Label>
                <Input
                  id="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Contoh: Ustadz M. Ilyas"
                  required
                  className="text-xs"
                  disabled={saving}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="role" className="text-xs">Peran / Jabatan</Label>
                <Input
                  id="role"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  placeholder="Contoh: Kepala Madrasah Ponpes Baitul Quran"
                  required
                  className="text-xs"
                  disabled={saving}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="quote" className="text-xs">Isi Testimoni</Label>
                <Textarea
                  id="quote"
                  value={quote}
                  onChange={(e) => setQuote(e.target.value)}
                  placeholder="Tuliskan pengalaman atau kepuasan menggunakan HalaqahId..."
                  required
                  rows={4}
                  className="text-xs"
                  disabled={saving}
                />
              </div>
              <Button type="submit" className="w-full font-bold text-xs" disabled={saving}>
                {saving && <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />}
                Tambah Testimoni
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>

      {/* Daftar Testimoni Aktif */}
      <div className="lg:col-span-7 space-y-4">
        <Card className="shadow-sm">
          <CardHeader>
            <CardTitle className="text-base flex items-center justify-between gap-2">
              <span>Daftar Testimoni Aktif</span>
              <div className="flex items-center gap-3">
                <label className="flex items-center gap-2 text-[11px] font-medium text-muted-foreground cursor-pointer">
                  <span>{sectionMeta.is_active ? "Tampil" : "Tersembunyi"}</span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={sectionMeta.is_active}
                    disabled={saving}
                    onClick={() => handleToggleActive(!sectionMeta.is_active)}
                    className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors disabled:opacity-50 ${
                      sectionMeta.is_active ? "bg-primary" : "bg-muted-foreground/30"
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-4 w-4 rounded-full bg-background shadow transition-transform ${
                        sectionMeta.is_active ? "translate-x-4" : "translate-x-0"
                      }`}
                    />
                  </button>
                </label>
                <span className="text-[11px] font-bold text-muted-foreground bg-muted px-2 py-0.5 rounded-full">
                  {testimonials.length} Item
                </span>
              </div>
            </CardTitle>
            <CardDescription className="text-xs">
              Testimoni di bawah ini disimpan aman di database server.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {testimonials.length === 0 ? (
              <div className="text-center py-8 text-xs text-muted-foreground flex flex-col items-center justify-center gap-2">
                <AlertCircle className="h-8 w-8 text-muted-foreground/45" />
                <p>Belum ada testimoni. Tambahkan di form sebelah kiri atau landing page akan kosong.</p>
              </div>
            ) : (
              <div className="divide-y divide-border border rounded-lg overflow-hidden bg-card">
                {testimonials.map((t) => (
                  <div key={t.id} className="p-4 hover:bg-muted/10 transition-colors flex items-start justify-between gap-4">
                    <div className="space-y-2 flex-1">
                      <div className="flex items-center gap-2">
                        <User className="h-4 w-4 text-primary" />
                        <span className="font-bold text-xs text-foreground">{t.name}</span>
                        <span className="text-[10px] text-muted-foreground">• {t.role}</span>
                      </div>
                      <p className="text-xs text-muted-foreground italic pl-6 leading-relaxed flex items-start gap-1">
                        <Quote className="h-3 w-3 shrink-0 text-primary/40 rotate-180" />
                        "{t.quote}"
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleDelete(t.id)}
                      className="text-red-500 hover:text-red-700 hover:bg-red-50 h-8 w-8 rounded-full shrink-0"
                      disabled={saving}
                    >
                      {saving ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Trash2 className="h-4 w-4" />
                      )}
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

    </div>
  );
}
