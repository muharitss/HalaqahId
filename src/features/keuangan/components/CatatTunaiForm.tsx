import { useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useKonfigurasiKeuangan, useTagihanList } from "../api/queries/useKeuanganQueries";
import { useCatatPembayaranTunai } from "../api/mutations/useKeuanganMutations";
import { useAuth } from "@/features/auth/components/auth-provider";
import { formatRupiah } from "../utils/format";
import { KuitansiDigitalCard } from "./KuitansiDigitalCard";
import type { KuitansiDigital } from "../types";

export function CatatTunaiForm({ defaultTagihanId }: { defaultTagihanId?: number }) {
  const { user, activeSekolah } = useAuth();
  const { data: config } = useKonfigurasiKeuangan();
  const { data: tagihanRes } = useTagihanList({ limit: 100 });
  const catatTunai = useCatatPembayaranTunai();

  const payableTagihan = useMemo(
    () =>
      (tagihanRes?.data || []).filter(
        (t) =>
          t.status === "BELUM_BAYAR" ||
          t.status === "CICILAN"
      ),
    [tagihanRes?.data]
  );

  const [selectedId, setSelectedId] = useState<string>(
    defaultTagihanId ? String(defaultTagihanId) : ""
  );
  const [modeBayar, setModeBayar] = useState<"LUNAS" | "CICILAN">("LUNAS");
  const [nominalInput, setNominalInput] = useState<string>("");
  const [tanggalBayar, setTanggalBayar] = useState<string>(
    new Date().toISOString().slice(0, 10)
  );
  const [catatan, setCatatan] = useState("");
  const [kirimWa, setKirimWa] = useState(true);

  const activeTagihan = useMemo(
    () => payableTagihan.find((t) => String(t.id_tagihan) === selectedId) || null,
    [payableTagihan, selectedId]
  );

  const nominalEfektif =
    modeBayar === "LUNAS"
      ? activeTagihan?.sisa_tagihan || 0
      : Math.max(0, Math.min(Number(nominalInput) || 0, activeTagihan?.sisa_tagihan || 0));

  const sisaSetelah = activeTagihan
    ? Math.max(0, activeTagihan.sisa_tagihan - nominalEfektif)
    : 0;

  const previewKuitansi: KuitansiDigital = {
    id_pembayaran: 0,
    nomor_kuitansi: "KWT/DRAFT/PREVIEW",
    status_verifikasi: "TERVERIFIKASI",
    status_tagihan: activeTagihan && sisaSetelah === 0 ? "LUNAS" : "CICILAN",
    tanggal_bayar: tanggalBayar || new Date().toISOString(),
    diverifikasi_at: new Date().toISOString(),
    nominal_bayar: nominalEfektif,
    sisa_tagihan: sisaSetelah,
    metode: "TUNAI",
    catatan: catatan || null,
    alasan_tolak_atau_void: null,
    judul_tagihan: activeTagihan?.judul_tagihan || "Pilih tagihan santri",
    nomor_tagihan: activeTagihan?.nomor_tagihan || "-",
    periode_bulan: activeTagihan?.periode_bulan || null,
    santri: {
      nama_santri: activeTagihan?.santri.nama_santri || "Nama Santri",
      nomor_induk_santri: activeTagihan?.santri.nomor_induk_santri || "-",
      nama_halaqah: activeTagihan?.santri.halaqah.name_halaqah || "Halaqah",
    },
    wali: null,
    lembaga: {
      nama_sekolah: activeSekolah?.nama_sekolah || "Lembaga Tahfidz",
      alamat: activeSekolah?.kota || "",
      no_telepon: null,
      logo_url: activeSekolah?.logo_url || null,
    },
    penandatangan: {
      nama: config?.nama_penandatangan_kuitansi || user?.name || "Bendahara Lembaga",
      jabatan: config?.jabatan_penandatangan || "Bendahara Lembaga",
    },
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTagihan || nominalEfektif <= 0) return;
    await catatTunai.mutateAsync({
      id_tagihan: activeTagihan.id_tagihan,
      nominal_bayar: nominalEfektif,
      tanggal_bayar: tanggalBayar,
      catatan: catatan.trim() || undefined,
      kirim_wa: kirimWa,
    });
    setSelectedId("");
    setNominalInput("");
    setCatatan("");
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12 items-start">
      <Card className="lg:col-span-7 border-border shadow-sm">
        <CardHeader>
          <CardTitle className="text-base">Catat Pembayaran Tunai / Cicilan</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label>Pilih Tagihan Santri Aktif</Label>
              <Select
                value={selectedId}
                onValueChange={(val) => {
                  setSelectedId(val);
                  const found = payableTagihan.find((t) => String(t.id_tagihan) === val);
                  if (found) setNominalInput(String(found.sisa_tagihan));
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Pilih santri & tagihan..." />
                </SelectTrigger>
                <SelectContent>
                  {payableTagihan.map((t) => (
                    <SelectItem key={t.id_tagihan} value={String(t.id_tagihan)}>
                      {t.santri.nama_santri} — {t.judul_tagihan} (Sisa{" "}
                      {formatRupiah(t.sisa_tagihan)})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Skema Pembayaran</Label>
              <div className="grid grid-cols-2 gap-2 rounded-lg bg-muted p-1">
                <Button
                  type="button"
                  size="sm"
                  variant={modeBayar === "LUNAS" ? "outline" : "ghost"}
                  className={modeBayar === "LUNAS" ? "bg-background shadow-xs border-primary" : ""}
                  onClick={() => setModeBayar("LUNAS")}
                >
                  Bayar Lunas
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={modeBayar === "CICILAN" ? "outline" : "ghost"}
                  className={modeBayar === "CICILAN" ? "bg-background shadow-xs border-primary" : ""}
                  onClick={() => setModeBayar("CICILAN")}
                >
                  Bayar Sebagian / Cicilan
                </Button>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="nominal-tunai">Nominal Diterima (Rp)</Label>
                <Input
                  id="nominal-tunai"
                  type="number"
                  min={1}
                  max={activeTagihan?.sisa_tagihan}
                  disabled={!activeTagihan || modeBayar === "LUNAS"}
                  value={modeBayar === "LUNAS" ? String(activeTagihan?.sisa_tagihan || 0) : nominalInput}
                  onChange={(e) => setNominalInput(e.target.value)}
                  className="tabular-nums font-semibold"
                />
                {activeTagihan && (
                  <p className="text-xs text-muted-foreground tabular-nums">
                    Sisa setelah bayar: <strong>{formatRupiah(sisaSetelah)}</strong>
                  </p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="tanggal-tunai">Tanggal Bayar</Label>
                <Input
                  id="tanggal-tunai"
                  type="date"
                  value={tanggalBayar}
                  onChange={(e) => setTanggalBayar(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="catatan-tunai">Catatan Bendahara (Opsional)</Label>
              <Textarea
                id="catatan-tunai"
                value={catatan}
                onChange={(e) => setCatatan(e.target.value)}
                placeholder="Contoh: Diterima tunai dari wali saat penjemputan sore."
                rows={2}
              />
            </div>

            <div className="flex items-center space-x-2">
              <Checkbox
                id="kirim-wa-tunai"
                checked={kirimWa}
                onCheckedChange={(v) => setKirimWa(Boolean(v))}
              />
              <Label htmlFor="kirim-wa-tunai" className="text-xs font-normal cursor-pointer">
                Kirim kuitansi digital otomatis via WhatsApp wali
              </Label>
            </div>

            <div className="flex justify-end pt-2">
              <Button
                type="submit"
                disabled={!activeTagihan || nominalEfektif <= 0 || catatTunai.isPending}
              >
                {catatTunai.isPending ? "Menyimpan..." : "Simpan & Terbitkan Kuitansi"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <div className="lg:col-span-5 space-y-2">
        <p className="text-xs font-semibold text-muted-foreground">
          PRATINJAU KUITANSI YANG AKAN TERBIT
        </p>
        <KuitansiDigitalCard kuitansi={previewKuitansi} showActions={false} />
      </div>
    </div>
  );
}
