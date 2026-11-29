import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { santriService } from "@/features/santri/api/services/santriService";
import type { HubunganWali, SantriWali } from "@/features/santri/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Loader2, Plus, Trash2, Edit2, Phone, Star } from "lucide-react";
import { toast } from "sonner";
import { getErrorMessage } from "@/utils/error";

const HUBUNGAN_OPTIONS: HubunganWali[] = ["AYAH", "IBU", "WALI", "KAKEK", "NENEK", "PAMAN", "LAINNYA"];

interface SantriWaliManagerProps {
  santriId: number;
}

export const SantriWaliManager: React.FC<SantriWaliManagerProps> = ({ santriId }) => {
  const queryClient = useQueryClient();
  const [editingId, setEditingId] = useState<number | null>(null);
  const [showForm, setShowForm] = useState(false);

  const [namaWali, setNamaWali] = useState("");
  const [hubungan, setHubungan] = useState<HubunganWali>("AYAH");
  const [noTelepon, setNoTelepon] = useState("");
  const [email, setEmail] = useState("");
  const [isPrimary, setIsPrimary] = useState(true);
  const [waOptIn, setWaOptIn] = useState(true);

  const queryKey = ["santri-wali", santriId];

  const { data: waliList = [], isLoading } = useQuery({
    queryKey,
    queryFn: () => santriService.getWaliList(santriId),
    enabled: !!santriId,
  });

  const resetForm = () => {
    setEditingId(null);
    setNamaWali("");
    setHubungan("AYAH");
    setNoTelepon("");
    setEmail("");
    setIsPrimary(true);
    setWaOptIn(true);
    setShowForm(false);
  };

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey });
    queryClient.invalidateQueries({ queryKey: ["santri"] });
    queryClient.invalidateQueries({ queryKey: ["halaqah-management"] });
  };

  const saveMutation = useMutation({
    mutationFn: async () => {
      const payload = {
        nama_wali: namaWali.trim(),
        hubungan,
        no_telepon: noTelepon.trim() || undefined,
        email: email.trim() || undefined,
        is_primary_contact: isPrimary,
        wa_opt_in: waOptIn,
      };
      if (editingId) {
        return santriService.updateWali(santriId, editingId, payload);
      }
      return santriService.createWali(santriId, payload);
    },
    onSuccess: () => {
      toast.success(editingId ? "Data wali diperbarui" : "Wali santri ditambahkan");
      invalidateAll();
      resetForm();
    },
    onError: (err) => {
      toast.error(getErrorMessage(err, "Gagal menyimpan data wali"));
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (waliId: number) => santriService.deleteWali(santriId, waliId),
    onSuccess: () => {
      toast.success("Data wali dihapus");
      invalidateAll();
    },
    onError: (err) => {
      toast.error(getErrorMessage(err, "Gagal menghapus data wali"));
    },
  });

  const startEdit = (w: SantriWali) => {
    setEditingId(w.id_wali);
    setNamaWali(w.nama_wali);
    setHubungan(w.hubungan);
    setNoTelepon(w.no_telepon || "");
    setEmail(w.email || "");
    setIsPrimary(w.is_primary_contact);
    setWaOptIn(w.wa_opt_in);
    setShowForm(true);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-semibold">Daftar Wali Terdaftar ({waliList.length})</p>
          <p className="text-xs text-muted-foreground">
            Nomor WhatsApp wali digunakan untuk menerima OTP login Portal Wali.
          </p>
        </div>
        {!showForm && (
          <Button type="button" size="sm" variant="outline" onClick={() => setShowForm(true)}>
            <Plus className="h-3.5 w-3.5 mr-1" /> Tambah Wali
          </Button>
        )}
      </div>

      {showForm && (
        <div className="rounded-lg border bg-muted/20 p-3.5 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label className="text-xs">Nama Wali *</Label>
              <Input
                value={namaWali}
                onChange={(e) => setNamaWali(e.target.value)}
                placeholder="Nama lengkap wali"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Hubungan *</Label>
              <Select value={hubungan} onValueChange={(v) => setHubungan(v as HubunganWali)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {HUBUNGAN_OPTIONS.map((opt) => (
                    <SelectItem key={opt} value={opt}>{opt}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">No. WhatsApp / Telepon *</Label>
              <Input
                value={noTelepon}
                onChange={(e) => setNoTelepon(e.target.value)}
                placeholder="081234567890"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Email (Opsional)</Label>
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="wali@contoh.com"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-4 pt-1">
            <label className="flex items-center gap-2 text-xs cursor-pointer">
              <Checkbox checked={isPrimary} onCheckedChange={(c) => setIsPrimary(Boolean(c))} />
              <span>Kontak Utama</span>
            </label>
            <label className="flex items-center gap-2 text-xs cursor-pointer">
              <Checkbox checked={waOptIn} onCheckedChange={(c) => setWaOptIn(Boolean(c))} />
              <span>Aktifkan Notifikasi & OTP WhatsApp</span>
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" size="sm" onClick={resetForm}>
              Batal
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={!namaWali.trim() || saveMutation.isPending}
              onClick={() => saveMutation.mutate()}
            >
              {saveMutation.isPending && <Loader2 className="h-3.5 w-3.5 mr-1 animate-spin" />}
              {editingId ? "Simpan Perubahan" : "Simpan Wali"}
            </Button>
          </div>
        </div>
      )}

      {isLoading ? (
        <div className="flex items-center gap-2 text-xs text-muted-foreground py-4 justify-center">
          <Loader2 className="h-4 w-4 animate-spin" /> Memuat data wali...
        </div>
      ) : waliList.length === 0 ? (
        <div className="rounded-lg border border-dashed p-5 text-center text-xs text-muted-foreground">
          Belum ada wali terdaftar untuk santri ini. Tambahkan minimal 1 wali agar orang tua dapat masuk ke Portal Wali.
        </div>
      ) : (
        <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
          {waliList.map((w) => (
            <div key={w.id_wali} className="rounded-lg border p-3 flex items-center justify-between gap-2 bg-card">
              <div className="min-w-0 space-y-0.5">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="font-semibold text-sm">{w.nama_wali}</span>
                  <Badge variant="outline" className="text-[10px]">{w.hubungan}</Badge>
                  {w.is_primary_contact && (
                    <Badge className="text-[10px] gap-1 bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/30" variant="outline">
                      <Star className="h-2.5 w-2.5" /> Utama
                    </Badge>
                  )}
                </div>
                <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                  <Phone className="h-3 w-3" /> {w.no_telepon || "-"}
                  {w.wa_opt_in && <span className="text-emerald-600 dark:text-emerald-400">• WA OTP Aktif</span>}
                </p>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <Button type="button" variant="ghost" size="icon" className="h-7 w-7" onClick={() => startEdit(w)}>
                  <Edit2 className="h-3.5 w-3.5" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 text-destructive hover:text-destructive"
                  disabled={deleteMutation.isPending}
                  onClick={() => {
                    if (confirm(`Hapus data wali ${w.nama_wali}?`)) {
                      deleteMutation.mutate(w.id_wali);
                    }
                  }}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
