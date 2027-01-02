import React, { useEffect, useState } from "react";
import { MessageSquare, Plus, Quote, Trash2, User } from "lucide-react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { landingService } from "@/features/landing/api";
import type { LandingSection } from "../types/superadmin.types";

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

interface TestimonialsCardProps {
  isOnline?: boolean;
}

const DEFAULT_SECTION_META: TestimonialSectionMeta = {
  title: "Testimoni Lembaga",
  subtitle: "Apa Kata Mereka yang Telah Menggunakan HalaqahId?",
  is_active: false,
  order: 6,
};

const MAX_QUOTE_LENGTH = 500;

export function TestimonialsCard({ isOnline = true }: TestimonialsCardProps) {
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  const [sectionMeta, setSectionMeta] =
    useState<TestimonialSectionMeta>(DEFAULT_SECTION_META);
  const [name, setName] = useState("");
  const [role, setRole] = useState("");
  const [quote, setQuote] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<Testimonial | null>(null);

  useEffect(() => {
    void fetchTestimonials();
  }, []);

  const fetchTestimonials = async () => {
    setLoading(true);
    try {
      const res = await landingService.getAdminSections();
      if (res && res.success) {
        const sections: LandingSection[] = Array.isArray(res.data) ? res.data : [];
        const testimonialsSec = sections.find(
          (s) => s.section_key === "testimonials"
        );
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
          setTestimonials(
            Array.isArray(testimonialsSec.content)
              ? (testimonialsSec.content as Testimonial[])
              : []
          );
        } else {
          setSectionMeta(DEFAULT_SECTION_META);
          setTestimonials([]);
        }
      }
    } catch {
      toast.error("Gagal memuat testimoni dari server.");
    } finally {
      setLoading(false);
    }
  };

  const saveToBackend = async (
    data: Testimonial[],
    nextIsActive = sectionMeta.is_active
  ) => {
    await landingService.updateAdminSection("testimonials", {
      title: sectionMeta.title,
      subtitle: sectionMeta.subtitle,
      content: data,
      is_active: nextIsActive,
      order: sectionMeta.order,
    });
    setTestimonials(data);
    setSectionMeta((prev) => ({ ...prev, is_active: nextIsActive }));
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
      toast.error("Semua kolom testimoni wajib diisi.");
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

      setName("");
      setRole("");
      setQuote("");
      toast.success("Testimoni baru berhasil disimpan.");
    } catch {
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
      toast.success("Testimoni berhasil dihapus.");
    } catch {
      toast.error("Gagal menghapus testimoni.");
    } finally {
      setSaving(false);
    }
  };

  const isDisabled = saving || !isOnline;

  if (loading) {
    return (
      <div
        className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
        aria-busy="true"
        aria-label="Memuat testimoni lembaga"
      >
        <div className="lg:col-span-5">
          <Card className="rounded-xl border border-border bg-card shadow-sm">
            <CardHeader className="border-b border-border pb-4 space-y-2">
              <Skeleton className="h-5 w-40 rounded-md" />
              <Skeleton className="h-4 w-64 rounded-md" />
            </CardHeader>
            <CardContent className="pt-5 space-y-4">
              <Skeleton className="h-9 w-full rounded-md" />
              <Skeleton className="h-9 w-full rounded-md" />
              <Skeleton className="h-24 w-full rounded-md" />
              <Skeleton className="h-9 w-full rounded-md" />
            </CardContent>
          </Card>
        </div>
        <div className="lg:col-span-7">
          <Card className="rounded-xl border border-border bg-card shadow-sm">
            <CardHeader className="border-b border-border pb-4 space-y-2">
              <Skeleton className="h-5 w-48 rounded-md" />
              <Skeleton className="h-4 w-72 rounded-md" />
            </CardHeader>
            <CardContent className="pt-5 space-y-3">
              <Skeleton className="h-20 w-full rounded-lg" />
              <Skeleton className="h-20 w-full rounded-lg" />
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Form Tambah Testimoni */}
      <div className="lg:col-span-5">
        <Card className="rounded-xl border border-border bg-card shadow-sm">
          <CardHeader className="border-b border-border pb-4">
            <CardTitle className="text-base font-semibold text-foreground flex items-center gap-2">
              <Plus className="h-4 w-4 text-primary" aria-hidden="true" />
              <span>Tambah Testimoni Baru</span>
            </CardTitle>
            <CardDescription className="text-sm text-muted-foreground">
              Tambahkan ulasan dari mudir atau koordinator tahfidz mitra.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-5">
            <form onSubmit={handleAdd} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="testimonial-name" className="text-sm font-medium text-foreground">
                  Nama Lengkap
                </Label>
                <Input
                  id="testimonial-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Contoh: Ustadz M. Ilyas"
                  required
                  disabled={isDisabled}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="testimonial-role" className="text-sm font-medium text-foreground">
                  Peran / Jabatan
                </Label>
                <Input
                  id="testimonial-role"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  placeholder="Contoh: Kepala Madrasah Ponpes Baitul Quran"
                  required
                  disabled={isDisabled}
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <Label
                    htmlFor="testimonial-quote"
                    className="text-sm font-medium text-foreground"
                  >
                    Isi Testimoni
                  </Label>
                  <span className="text-xs text-muted-foreground tabular-nums">
                    {quote.length}/{MAX_QUOTE_LENGTH}
                  </span>
                </div>
                <Textarea
                  id="testimonial-quote"
                  value={quote}
                  onChange={(e) => setQuote(e.target.value)}
                  placeholder="Tuliskan pengalaman menggunakan HalaqahId..."
                  required
                  maxLength={MAX_QUOTE_LENGTH}
                  rows={4}
                  disabled={isDisabled}
                  className="text-sm"
                />
              </div>

              <Button type="submit" size="sm" className="w-full" disabled={isDisabled}>
                {saving ? "Menyimpan..." : "Tambah Testimoni"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>

      {/* Daftar Testimoni Aktif */}
      <div className="lg:col-span-7">
        <Card className="rounded-xl border border-border bg-card shadow-sm overflow-hidden">
          <CardHeader className="border-b border-border pb-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <CardTitle className="text-base font-semibold text-foreground">
                  Daftar Testimoni Lembaga
                </CardTitle>
                <Badge variant="secondary" className="text-xs font-medium tabular-nums">
                  {testimonials.length} Item
                </Badge>
              </div>
              <div className="flex items-center gap-2">
                <Label
                  htmlFor="testimonials-visibility-switch"
                  className="text-xs font-medium text-muted-foreground cursor-pointer"
                >
                  {sectionMeta.is_active ? "Tampil" : "Tersembunyi"}
                </Label>
                <Switch
                  id="testimonials-visibility-switch"
                  checked={sectionMeta.is_active}
                  disabled={isDisabled}
                  onCheckedChange={handleToggleActive}
                  aria-label="Tampilkan seksi testimoni di halaman utama"
                />
              </div>
            </div>
            <CardDescription className="text-sm text-muted-foreground max-w-[65ch]">
              Kelola ulasan terverifikasi yang ditampilkan pada halaman pemasaran publik.
            </CardDescription>
          </CardHeader>

          <CardContent className="p-0">
            {testimonials.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-2 py-12 px-6 text-center">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
                  <MessageSquare className="h-5 w-5" aria-hidden="true" />
                </div>
                <p className="text-sm font-medium text-foreground">
                  Belum ada testimoni
                </p>
                <p className="text-xs text-muted-foreground max-w-xs">
                  Tambahkan testimoni melalui formulir di sebelah kiri agar seksi ini siap ditampilkan.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-border">
                {testimonials.map((t) => (
                  <div
                    key={t.id}
                    className="p-4 sm:p-5 hover:bg-muted/30 transition-colors flex items-start justify-between gap-4"
                  >
                    <div className="space-y-2 flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <User className="h-4 w-4 text-muted-foreground shrink-0" aria-hidden="true" />
                        <span className="font-semibold text-sm text-foreground">
                          {t.name}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          · {t.role}
                        </span>
                      </div>
                      <p className="text-sm text-muted-foreground leading-relaxed max-w-[65ch] pl-6 flex items-start gap-1.5">
                        <Quote
                          className="h-3.5 w-3.5 shrink-0 text-muted-foreground/60 mt-1"
                          aria-hidden="true"
                        />
                        <span>&ldquo;{t.quote}&rdquo;</span>
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => setConfirmDelete(t)}
                      aria-label={`Hapus testimoni ${t.name}`}
                      className="text-destructive hover:text-destructive hover:bg-destructive/10 h-8 w-8 rounded-md shrink-0"
                      disabled={isDisabled}
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <AlertDialog
        open={Boolean(confirmDelete)}
        onOpenChange={(open) => !open && setConfirmDelete(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus Testimoni?</AlertDialogTitle>
            <AlertDialogDescription>
              Testimoni dari <strong className="text-foreground">{confirmDelete?.name}</strong>{" "}
              akan dihapus permanen dari halaman utama.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => {
                if (confirmDelete) {
                  void handleDelete(confirmDelete.id);
                  setConfirmDelete(null);
                }
              }}
            >
              Ya, Hapus
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
