import { useEffect, useState } from "react";
import { Plus, Trash2, Users } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Term } from "@/components/ui/Term";
import {
  useAntreanVerifikasi,
  useJenisTagihan,
  useKonfigurasiKeuangan,
  useSiblingCandidates,
  useSkemaKeringanan,
} from "../api/queries/useKeuanganQueries";
import {
  useCreateBeasiswa,
  useCreateJenisTagihan,
  useDeleteBeasiswa,
  useDeleteJenisTagihan,
  useUpdateKonfigurasiKeuangan,
} from "../api/mutations/useKeuanganMutations";
import { KeuanganSubNav } from "../components/KeuanganSubNav";
import { formatRupiah } from "../utils/format";
import type {
  KategoriSosial,
  KategoriTagihan,
  ModePaymentGatewaySekolah,
  PenanggungBiayaAdmin,
  RekeningBankItem,
  TipeKeringanan,
} from "../types";

export default function PengaturanKeuanganPage() {
  const { data: antrean = [] } = useAntreanVerifikasi();
  const { data: jenisList = [] } = useJenisTagihan();
  const { data: beasiswaList = [] } = useSkemaKeringanan();
  const { data: config } = useKonfigurasiKeuangan();
  const [showSiblings, setShowSiblings] = useState(false);
  const { data: siblingGroups = [] } = useSiblingCandidates(showSiblings);

  const createJenis = useCreateJenisTagihan();
  const deleteJenis = useDeleteJenisTagihan();
  const createBeasiswa = useCreateBeasiswa();
  const deleteBeasiswa = useDeleteBeasiswa();
  const updateConfig = useUpdateKonfigurasiKeuangan();

  // Dialog states
  const [openJenis, setOpenJenis] = useState(false);
  const [namaJenis, setNamaJenis] = useState("");
  const [kategoriJenis, setKategoriJenis] = useState<KategoriTagihan>("BULANAN");
  const [nominalJenis, setNominalJenis] = useState("250000");
  const [jatuhTempoJenis, setJatuhTempoJenis] = useState("10");
  const [bolehCicilJenis, setBolehCicilJenis] = useState(false);

  const [openBeasiswa, setOpenBeasiswa] = useState(false);
  const [idSantriBeasiswa, setIdSantriBeasiswa] = useState("");
  const [tipeBeasiswa, setTipeBeasiswa] = useState<TipeKeringanan>("BEASISWA_PENUH");
  const [kategoriSosial, setKategoriSosial] = useState<KategoriSosial>("YATIM");
  const [nilaiPotongan, setNilaiPotongan] = useState("100");
  const [catatanRahasia, setCatatanRahasia] = useState("");

  // Config form state
  const [labelSpp, setLabelSpp] = useState("Syahriah");
  const [banks, setBanks] = useState<RekeningBankItem[]>([]);
  const [gatewayProvider, setGatewayProvider] = useState<ModePaymentGatewaySekolah>("OFF");
  const [serverKey, setServerKey] = useState("");
  const [biayaAdmin, setBiayaAdmin] = useState<PenanggungBiayaAdmin>("WALI");
  const [autoH3, setAutoH3] = useState(true);
  const [autoDue, setAutoDue] = useState(true);
  const [tplH3, setTplH3] = useState("");
  const [penandatangan, setPenandatangan] = useState("");

  useEffect(() => {
    if (!config) return;
    setLabelSpp(config.label_spp || "Syahriah");
    setBanks(config.daftar_rekening_bank || []);
    setGatewayProvider(config.payment_gateway_provider || "OFF");
    setBiayaAdmin(config.biaya_admin_ditanggung || "WALI");
    setAutoH3(config.auto_reminder_h3);
    setAutoDue(config.auto_reminder_due);
    setTplH3(config.template_wa_h3 || "");
    setPenandatangan(config.nama_penandatangan_kuitansi || "");
  }, [config]);

  const handleSaveJenis = async (e: React.FormEvent) => {
    e.preventDefault();
    await createJenis.mutateAsync({
      nama_tagihan: namaJenis.trim(),
      kategori: kategoriJenis,
      nominal_default: Number(nominalJenis) || 0,
      tanggal_jatuh_tempo: Number(jatuhTempoJenis) || 10,
      boleh_cicil: bolehCicilJenis,
    });
    setNamaJenis("");
    setOpenJenis(false);
  };

  const handleSaveBeasiswa = async (e: React.FormEvent) => {
    e.preventDefault();
    await createBeasiswa.mutateAsync({
      id_santri: Number(idSantriBeasiswa),
      tipe_keringanan: tipeBeasiswa,
      kategori_sosial: kategoriSosial,
      nilai_potongan: tipeBeasiswa === "BEASISWA_PENUH" ? 100 : Number(nilaiPotongan) || 0,
      catatan_rahasia: catatanRahasia.trim() || undefined,
    });
    setIdSantriBeasiswa("");
    setCatatanRahasia("");
    setOpenBeasiswa(false);
  };

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateConfig.mutateAsync({
      label_spp: labelSpp.trim() || "Syahriah",
      daftar_rekening_bank: banks.filter(
        (b) => b.bank.trim() && b.nomor_rekening.trim() && b.atas_nama.trim()
      ),
      payment_gateway_provider: gatewayProvider,
      ...(serverKey.trim()
        ? {
            payment_gateway_credentials:
              gatewayProvider === "XENDIT"
                ? { callback_token: serverKey.trim(), secret_key: serverKey.trim() }
                : { server_key: serverKey.trim() },
          }
        : {}),
      biaya_admin_ditanggung: biayaAdmin,
      auto_reminder_h3: autoH3,
      auto_reminder_due: autoDue,
      template_wa_h3: tplH3,
      nama_penandatangan_kuitansi: penandatangan.trim() || null,
    });
    setServerKey("");
  };

  const waPreviewSample = tplH3
    .replace(/\{nama_wali\}/g, "Hendra Kurniawan")
    .replace(/\{nama_santri\}/g, "Muhammad Faiz Ramadhan")
    .replace(/\{label_spp\}/g, labelSpp || "Syahriah")
    .replace(/\{periode\}/g, "Desember 2026")
    .replace(/\{nominal\}/g, "Rp 250.000")
    .replace(/\{sisa_tagihan\}/g, "Rp 250.000")
    .replace(/\{jatuh_tempo\}/g, "10 Desember 2026")
    .replace(/\{link_portal\}/g, "halaqah.id/al-furqan/portal")
    .replace(/\{nama_lembaga\}/g, "Rumah Tahfidz Al-Furqan");

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          Pengaturan Keuangan &amp; Beasiswa
        </h1>
        <p className="text-sm text-muted-foreground">
          Kelola tarif {labelSpp}, tagihan insidental, beasiswa yatim-dhuafa, rekening bank, QRIS/VA,
          dan template pengingat WhatsApp santun.
        </p>
      </div>

      <KeuanganSubNav antreanCount={antrean.length} />

      <Tabs defaultValue="tarif" className="space-y-6">
        <TabsList>
          <TabsTrigger value="tarif">Tarif &amp; Beasiswa</TabsTrigger>
          <TabsTrigger value="kanal">Rekening, QRIS/VA &amp; WA Santun</TabsTrigger>
        </TabsList>

        <TabsContent value="tarif" className="space-y-6">
          {/* Tarif / Jenis Tagihan */}
          <Card className="border-border shadow-sm overflow-hidden">
            <CardHeader className="flex flex-row items-center justify-between gap-4">
              <div>
                <CardTitle className="text-base">Jenis Tagihan &amp; Tarif Lembaga</CardTitle>
                <CardDescription>
                  Mendukung tagihan bulanan maupun insidental (Daftar Ulang, Ujian Tasmi&apos;, Haflah).
                </CardDescription>
              </div>
              <Button size="sm" className="gap-1.5" onClick={() => setOpenJenis(true)}>
                <Plus className="h-4 w-4" />
                Tambah Jenis Tagihan
              </Button>
            </CardHeader>
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40">
                  <TableHead>Nama Tagihan</TableHead>
                  <TableHead>Kategori</TableHead>
                  <TableHead className="text-right">Nominal Default</TableHead>
                  <TableHead>Jatuh Tempo</TableHead>
                  <TableHead className="text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {jenisList.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center text-sm text-muted-foreground py-8">
                      Belum ada jenis tagihan. Klik &ldquo;Tambah Jenis Tagihan&rdquo; untuk memulai.
                    </TableCell>
                  </TableRow>
                ) : (
                  jenisList.map((j) => (
                    <TableRow key={j.id_jenis_tagihan}>
                      <TableCell className="font-semibold text-sm">{j.nama_tagihan}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className="text-xs">
                          {j.kategori === "BULANAN" ? "Bulanan" : "Insidental"}
                          {j.boleh_cicil ? " · Bisa Cicil" : ""}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right font-semibold tabular-nums">
                        {formatRupiah(j.nominal_default)}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {j.kategori === "BULANAN"
                          ? `Tanggal ${j.tanggal_jatuh_tempo} setiap bulan`
                          : "Sesuai jadwal"}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-muted-foreground hover:text-destructive"
                          onClick={() => deleteJenis.mutate(j.id_jenis_tagihan)}
                          aria-label={`Hapus ${j.nama_tagihan}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </Card>

          {/* Beasiswa & Diskon Saudara */}
          <Card className="border-border shadow-sm overflow-hidden">
            <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-4">
              <div>
                <CardTitle className="text-base">
                  Beasiswa Yatim-Dhuafa, Subsidi &amp; Diskon Kakak-Beradik
                </CardTitle>
                <CardDescription>
                  Penerima beasiswa penuh (Rp 0) bebas dari pengingat WA dan tidak memengaruhi rasio tunggakan.
                </CardDescription>
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="gap-1.5"
                  onClick={() => setShowSiblings((v) => !v)}
                >
                  <Users className="h-4 w-4" />
                  Deteksi Kakak-Beradik
                </Button>
                <Button variant="outline" size="sm" className="gap-1.5" onClick={() => setOpenBeasiswa(true)}>
                  <Plus className="h-4 w-4" />
                  Tambah Penerima
                </Button>
              </div>
            </CardHeader>

            {showSiblings && (
              <div className="px-6 pb-4">
                <Alert>
                  <AlertDescription className="text-xs space-y-1">
                    <strong>
                      Ditemukan {siblingGroups.length} keluarga dengan lebih dari 1 <Term code="SANTRI" /> aktif:
                    </strong>
                    {siblingGroups.map((g, i) => (
                      <div key={i}>
                        • Wali {g.nama_wali} ({g.no_telepon}):{" "}
                        {g.santri.map((s) => `${s.nama_santri} (#${s.id_santri})`).join(", ")}
                      </div>
                    ))}
                  </AlertDescription>
                </Alert>
              </div>
            )}

            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40">
                  <TableHead>
                    <Term code="SANTRI" /> &amp; <Term code="HALAQAH" />
                  </TableHead>
                  <TableHead>Kategori Sosial</TableHead>
                  <TableHead>Skema Potongan</TableHead>
                  <TableHead>Pengingat WA</TableHead>
                  <TableHead className="text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {beasiswaList.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center text-sm text-muted-foreground py-8">
                      Belum ada penerima beasiswa atau diskon khusus.
                    </TableCell>
                  </TableRow>
                ) : (
                  beasiswaList.map((b) => (
                    <TableRow key={b.id_skema}>
                      <TableCell>
                        <div className="font-semibold text-sm">{b.santri.nama_santri}</div>
                        <div className="text-xs text-muted-foreground">
                          {b.santri.halaqah.name_halaqah}
                        </div>
                      </TableCell>
                      <TableCell className="text-xs">{b.kategori_sosial}</TableCell>
                      <TableCell className="text-xs font-medium tabular-nums">
                        {b.tipe_keringanan === "BEASISWA_PENUH"
                          ? "Beasiswa Penuh (100% · Rp 0)"
                          : b.tipe_keringanan === "DISKON_PERSEN"
                            ? `Subsidi ${b.nilai_potongan}%`
                            : `Potongan ${formatRupiah(b.nilai_potongan)}`}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {b.tipe_keringanan === "BEASISWA_PENUH"
                          ? "Bebas Pengingat WA"
                          : "Aktif (nominal netto)"}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-muted-foreground hover:text-destructive"
                          onClick={() => deleteBeasiswa.mutate(b.id_skema)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </Card>
        </TabsContent>

        <TabsContent value="kanal">
          <form onSubmit={handleSaveConfig} className="space-y-6">
            <div className="grid gap-6 lg:grid-cols-2">
              <Card className="border-border shadow-sm">
                <CardHeader>
                  <CardTitle className="text-base">Rekening Transfer Manual &amp; Label Biaya</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label>Istilah Biaya Bulanan</Label>
                      <Input
                        value={labelSpp}
                        onChange={(e) => setLabelSpp(e.target.value)}
                        placeholder="Syahriah / SPP / Infaq Bulanan"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Penandatangan Kuitansi</Label>
                      <Input
                        value={penandatangan}
                        onChange={(e) => setPenandatangan(e.target.value)}
                        placeholder="Ustadzah Siti Rahmah"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label>Daftar Rekening Lembaga</Label>
                    {banks.map((b, idx) => (
                      <div key={idx} className="grid grid-cols-12 gap-2">
                        <Input
                          className="col-span-3"
                          placeholder="BSI"
                          value={b.bank}
                          onChange={(e) =>
                            setBanks((prev) =>
                              prev.map((row, i) => (i === idx ? { ...row, bank: e.target.value } : row))
                            )
                          }
                        />
                        <Input
                          className="col-span-4 tabular-nums"
                          placeholder="No. Rekening"
                          value={b.nomor_rekening}
                          onChange={(e) =>
                            setBanks((prev) =>
                              prev.map((row, i) =>
                                i === idx ? { ...row, nomor_rekening: e.target.value } : row
                              )
                            )
                          }
                        />
                        <Input
                          className="col-span-4"
                          placeholder="Atas Nama"
                          value={b.atas_nama}
                          onChange={(e) =>
                            setBanks((prev) =>
                              prev.map((row, i) =>
                                i === idx ? { ...row, atas_nama: e.target.value } : row
                              )
                            )
                          }
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="col-span-1 text-muted-foreground hover:text-destructive"
                          onClick={() => setBanks((prev) => prev.filter((_, i) => i !== idx))}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        setBanks((prev) => [...prev, { bank: "", nomor_rekening: "", atas_nama: "" }])
                      }
                    >
                      + Tambah Rekening
                    </Button>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-border shadow-sm">
                <CardHeader>
                  <CardTitle className="text-base">Pembayaran Otomatis QRIS &amp; Virtual Account</CardTitle>
                  <CardDescription>
                    Kredensial merchant dienkripsi per sekolah agar dana SPP langsung masuk rekening lembaga.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-1.5">
                    <Label>Provider Payment Gateway</Label>
                    <Select
                      value={gatewayProvider}
                      onValueChange={(v) => setGatewayProvider(v as ModePaymentGatewaySekolah)}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="OFF">Nonaktif (Hanya Tunai &amp; Transfer Manual)</SelectItem>
                        <SelectItem value="MIDTRANS">Midtrans (QRIS / VA Merchant Lembaga)</SelectItem>
                        <SelectItem value="XENDIT">Xendit (QRIS / VA Merchant Lembaga)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {gatewayProvider !== "OFF" && (
                    <>
                      <div className="space-y-1.5">
                        <Label>
                          Server Key / Callback Token{" "}
                          {config?.has_gateway_credentials && (
                            <span className="text-xs text-[#336400]">(Tersimpan &amp; terenkripsi)</span>
                          )}
                        </Label>
                        <Input
                          type="password"
                          value={serverKey}
                          onChange={(e) => setServerKey(e.target.value)}
                          placeholder="Kosongkan jika tidak ingin mengubah key"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <Label>Biaya Admin Transaksi</Label>
                        <Select
                          value={biayaAdmin}
                          onValueChange={(v) => setBiayaAdmin(v as PenanggungBiayaAdmin)}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="WALI">Ditanggung Wali Santri</SelectItem>
                            <SelectItem value="LEMBAGA">Ditanggung Lembaga</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>
            </div>

            <div className="grid gap-6 lg:grid-cols-12">
              <Card className="lg:col-span-7 border-border shadow-sm">
                <CardHeader>
                  <CardTitle className="text-base">Jadwal &amp; Template Pengingat WhatsApp Santun</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex flex-wrap gap-6">
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="auto-h3"
                        checked={autoH3}
                        onCheckedChange={(v) => setAutoH3(Boolean(v))}
                      />
                      <Label htmlFor="auto-h3" className="text-xs font-normal cursor-pointer">
                        Otomatis H-3 sebelum jatuh tempo
                      </Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="auto-due"
                        checked={autoDue}
                        onCheckedChange={(v) => setAutoDue(Boolean(v))}
                      />
                      <Label htmlFor="auto-due" className="text-xs font-normal cursor-pointer">
                        Otomatis hari jatuh tempo
                      </Label>
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="tpl-wa-h3">Template Pengingat H-3</Label>
                    <Textarea
                      id="tpl-wa-h3"
                      rows={7}
                      value={tplH3}
                      onChange={(e) => setTplH3(e.target.value)}
                    />
                    <p className="text-[11px] text-muted-foreground">
                      Variabel: {"{nama_wali}"}, {"{nama_santri}"}, {"{label_spp}"}, {"{periode}"},{" "}
                      {"{nominal}"}, {"{jatuh_tempo}"}, {"{link_portal}"}, {"{nama_lembaga}"}
                    </p>
                  </div>
                  <Button type="submit" disabled={updateConfig.isPending}>
                    {updateConfig.isPending ? "Menyimpan..." : "Simpan Pengaturan Keuangan"}
                  </Button>
                </CardContent>
              </Card>

              <Card className="lg:col-span-5 border-border shadow-sm">
                <CardHeader>
                  <CardTitle className="text-sm text-muted-foreground">
                    PRATINJAU PESAN WHATSAPP WALI
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="rounded-xl border border-border bg-muted/40 p-4">
                    <div className="rounded-xl border border-[#cdeab9] bg-[#e2f6d4] p-4 text-xs leading-relaxed text-[#09090b] whitespace-pre-line">
                      {waPreviewSample}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </form>
        </TabsContent>
      </Tabs>

      {/* Dialog Tambah Jenis Tagihan */}
      <Dialog open={openJenis} onOpenChange={setOpenJenis}>
        <DialogContent className="sm:max-w-[440px]">
          <DialogHeader>
            <DialogTitle>Tambah Jenis Tagihan</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSaveJenis} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Nama Tagihan</Label>
              <Input
                required
                value={namaJenis}
                onChange={(e) => setNamaJenis(e.target.value)}
                placeholder="Contoh: Syahriah Bulanan — Program Reguler"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Kategori</Label>
                <Select
                  value={kategoriJenis}
                  onValueChange={(v) => setKategoriJenis(v as KategoriTagihan)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="BULANAN">Bulanan</SelectItem>
                    <SelectItem value="INSIDENTAL">Insidental</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Nominal (Rp)</Label>
                <Input
                  type="number"
                  min={0}
                  required
                  value={nominalJenis}
                  onChange={(e) => setNominalJenis(e.target.value)}
                />
              </div>
            </div>
            {kategoriJenis === "BULANAN" && (
              <div className="space-y-1.5">
                <Label>Tanggal Jatuh Tempo (1–28)</Label>
                <Input
                  type="number"
                  min={1}
                  max={28}
                  value={jatuhTempoJenis}
                  onChange={(e) => setJatuhTempoJenis(e.target.value)}
                />
              </div>
            )}
            <div className="flex items-center space-x-2">
              <Checkbox
                id="boleh-cicil"
                checked={bolehCicilJenis}
                onCheckedChange={(v) => setBolehCicilJenis(Boolean(v))}
              />
              <Label htmlFor="boleh-cicil" className="text-xs font-normal cursor-pointer">
                Izinkan pembayaran parsial / cicilan
              </Label>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpenJenis(false)}>
                Batal
              </Button>
              <Button type="submit" disabled={createJenis.isPending}>
                Simpan
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Dialog Tambah Penerima Beasiswa / Diskon */}
      <Dialog open={openBeasiswa} onOpenChange={setOpenBeasiswa}>
        <DialogContent className="sm:max-w-[440px]">
          <DialogHeader>
            <DialogTitle>Tambah Penerima Beasiswa / Diskon</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSaveBeasiswa} className="space-y-4">
            <div className="space-y-1.5">
              <Label>ID Santri</Label>
              <Input
                type="number"
                min={1}
                required
                value={idSantriBeasiswa}
                onChange={(e) => setIdSantriBeasiswa(e.target.value)}
                placeholder="Masukkan ID santri"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Skema Keringanan</Label>
                <Select
                  value={tipeBeasiswa}
                  onValueChange={(v) => setTipeBeasiswa(v as TipeKeringanan)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="BEASISWA_PENUH">Beasiswa Penuh (Rp 0)</SelectItem>
                    <SelectItem value="DISKON_PERSEN">Subsidi Persen (%)</SelectItem>
                    <SelectItem value="SUBSIDI_NOMINAL">Subsidi Nominal (Rp)</SelectItem>
                    <SelectItem value="DISKON_SAUDARA">Diskon Kakak-Beradik (Rp)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Kategori Sosial</Label>
                <Select
                  value={kategoriSosial}
                  onValueChange={(v) => setKategoriSosial(v as KategoriSosial)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="YATIM">Yatim</SelectItem>
                    <SelectItem value="DHUAFA">Dhuafa</SelectItem>
                    <SelectItem value="PRESTASI">Prestasi</SelectItem>
                    <SelectItem value="ANAK_ASATIDZ">Anak Asatidz</SelectItem>
                    <SelectItem value="SAUDARA">Kakak-Beradik</SelectItem>
                    <SelectItem value="LAINNYA">Lainnya</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            {tipeBeasiswa !== "BEASISWA_PENUH" && (
              <div className="space-y-1.5">
                <Label>
                  {tipeBeasiswa === "DISKON_PERSEN" ? "Persentase Potongan (%)" : "Nominal Potongan (Rp)"}
                </Label>
                <Input
                  type="number"
                  min={1}
                  max={tipeBeasiswa === "DISKON_PERSEN" ? 100 : undefined}
                  required
                  value={nilaiPotongan}
                  onChange={(e) => setNilaiPotongan(e.target.value)}
                />
              </div>
            )}
            <div className="space-y-1.5">
              <Label>Catatan Internal (Khusus Bendahara/Admin)</Label>
              <Textarea
                rows={2}
                value={catatanRahasia}
                onChange={(e) => setCatatanRahasia(e.target.value)}
                placeholder="Tidak ditampilkan ke akun muhafiz."
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpenBeasiswa(false)}>
                Batal
              </Button>
              <Button type="submit" disabled={createBeasiswa.isPending}>
                Simpan
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
