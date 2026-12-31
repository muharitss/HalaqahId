import { Link, useParams } from "react-router-dom";
import { BookOpen, Calendar, CheckCircle2, FileText, MapPin, MessageCircle, Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { usePublicMicrosite } from "../hooks/usePpdbQueries";
import { buildWaMeUrl } from "../api/ppdb.api";

function formatDateId(value: string | null | undefined) {
  if (!value) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(value));
}

export default function PublicPpdbLandingPage() {
  const { slug = "" } = useParams();
  const { data, isLoading, isError } = usePublicMicrosite(slug);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background p-6 max-w-5xl mx-auto space-y-6">
        <Skeleton className="h-14 w-full rounded-xl" />
        <Skeleton className="h-56 w-full rounded-xl" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Skeleton className="h-40 rounded-xl" />
          <Skeleton className="h-40 rounded-xl" />
          <Skeleton className="h-40 rounded-xl" />
        </div>
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="min-h-screen bg-muted/30 flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-xl border border-border bg-card p-8 text-center space-y-3">
          <h1 className="text-xl font-semibold text-foreground">Halaman PPDB Tidak Ditemukan</h1>
          <p className="text-sm text-muted-foreground">
            Pastikan tautan pendaftaran yang Anda buka sudah benar dari panitia lembaga.
          </p>
          <Button asChild variant="outline">
            <Link to="/">Kembali ke Beranda</Link>
          </Button>
        </div>
      </div>
    );
  }

  const { sekolah, wave, upcoming_wave, programs } = data;
  const waLink = buildWaMeUrl(
    sekolah.whatsapp,
    `Assalamu'alaikum panitia PPDB ${sekolah.nama_sekolah}, saya ingin bertanya mengenai pendaftaran santri baru.`
  );

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      {/* Header White-Label */}
      <header className="sticky top-0 z-20 h-16 border-b border-border bg-background/95 backdrop-blur">
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-3">
          <Link to={`/ppdb/${slug}`} className="flex items-center gap-3 min-w-0">
            <div className="h-9 w-9 rounded-lg bg-[#477e00] text-white flex items-center justify-center overflow-hidden shrink-0">
              {sekolah.logo_url ? (
                <img src={sekolah.logo_url} alt={sekolah.nama_sekolah} className="h-full w-full object-cover" />
              ) : (
                <BookOpen className="h-4 w-4" />
              )}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold truncate">{sekolah.nama_sekolah}</p>
              <p className="text-xs text-muted-foreground truncate hidden sm:block">
                Penerimaan Santri Baru Online
              </p>
            </div>
          </Link>

          <div className="flex items-center gap-2 shrink-0">
            <Button asChild variant="outline" size="sm" className="gap-1.5">
              <Link to={`/ppdb/${slug}/status`}>
                <Search className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Cek Status</span>
              </Link>
            </Button>
            {wave && (
              <Button asChild size="sm">
                <Link to={`/ppdb/${slug}/daftar`}>Daftar Sekarang</Link>
              </Button>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Empty State: Gelombang Belum Dibuka */}
        {!wave ? (
          <section className="max-w-2xl mx-auto px-4 py-16 sm:py-24">
            <div className="rounded-xl border border-border bg-card p-8 sm:p-10 text-center space-y-5">
              <Badge variant="secondary" className="rounded-full px-3 py-1">
                Pendaftaran Belum Dibuka
              </Badge>
              <div className="space-y-2">
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
                  {upcoming_wave
                    ? `${upcoming_wave.nama_gelombang} Dibuka ${formatDateId(upcoming_wave.tanggal_buka)}`
                    : "Saat Ini Belum Ada Gelombang Aktif"}
                </h1>
                <p className="text-sm text-muted-foreground max-w-lg mx-auto leading-relaxed">
                  Sambil menunggu pembukaan pendaftaran berikutnya, Bapak/Ibu dapat menyiapkan berkas
                  berikut terlebih dahulu agar proses pendaftaran lebih cepat.
                </p>
              </div>
              <div className="rounded-lg border border-border bg-muted/30 p-5 text-left space-y-2 max-w-md mx-auto">
                <p className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                  <FileText className="h-3.5 w-3.5 text-muted-foreground" />
                  Persiapan Berkas
                </p>
                <ul className="text-xs text-muted-foreground space-y-1.5 list-disc pl-4">
                  <li>Foto Kartu Keluarga (KK) yang jelas dan terbaca</li>
                  <li>Akta Kelahiran calon santri (opsional)</li>
                  <li>Pas Foto 3x4 terbaru (opsional)</li>
                </ul>
              </div>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-2">
                {waLink && (
                  <Button asChild className="w-full sm:w-auto gap-2">
                    <a href={waLink} target="_blank" rel="noopener noreferrer">
                      <MessageCircle className="h-4 w-4" />
                      Hubungi Panitia via WhatsApp
                    </a>
                  </Button>
                )}
                <Button asChild variant="outline" className="w-full sm:w-auto">
                  <Link to={`/ppdb/${slug}/status`}>Cek Status Pendaftar Sebelumnya</Link>
                </Button>
              </div>
            </div>
          </section>
        ) : (
          <>
            {/* Hero Tenang */}
            <section className="border-b border-border bg-muted/30">
              <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-14 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-7 space-y-4">
                  <Badge className="bg-[#e2f6d4] text-[#336400] hover:bg-[#e2f6d4] border-transparent rounded-full px-3 py-1 font-medium">
                    {wave.nama_gelombang} Dibuka
                  </Badge>
                  <h1 className="text-2xl sm:text-4xl font-bold tracking-tight text-foreground leading-tight">
                    Penerimaan Santri Baru {sekolah.nama_sekolah}
                  </h1>
                  <p className="text-sm sm:text-base text-muted-foreground leading-relaxed max-w-2xl">
                    {wave.catatan_publik ||
                      "Daftar online dalam 3 langkah ringan dari HP tanpa perlu membuat akun terlebih dahulu. Konfirmasi nomor registrasi dan jadwal tes penempatan dikirim ke WhatsApp."}
                  </p>
                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <Button asChild size="lg">
                      <Link to={`/ppdb/${slug}/daftar`}>Mulai Pendaftaran</Link>
                    </Button>
                    <Button asChild variant="outline" size="lg">
                      <Link to={`/ppdb/${slug}/status`}>Cek Status Pendaftaran</Link>
                    </Button>
                  </div>
                </div>

                <div className="lg:col-span-5">
                  <div className="rounded-xl border border-border bg-card p-6 space-y-4">
                    <h2 className="text-base font-semibold text-foreground">
                      Informasi {wave.nama_gelombang}
                    </h2>
                    <div className="space-y-3 text-sm">
                      <div className="flex items-start gap-3">
                        <Calendar className="h-4 w-4 text-[#336400] dark:text-primary mt-0.5 shrink-0" />
                        <div>
                          <p className="text-xs text-muted-foreground">Periode Pendaftaran</p>
                          <p className="font-medium text-foreground">
                            {formatDateId(wave.tanggal_buka)} - {formatDateId(wave.tanggal_tutup)}
                          </p>
                        </div>
                      </div>
                      {(sekolah.alamat || sekolah.kota) && (
                        <div className="flex items-start gap-3 pt-2 border-t border-border">
                          <MapPin className="h-4 w-4 text-[#336400] dark:text-primary mt-0.5 shrink-0" />
                          <div>
                            <p className="text-xs text-muted-foreground">Sekretariat Lembaga</p>
                            <p className="font-medium text-foreground">
                              {[sekolah.alamat, sekolah.kota].filter(Boolean).join(", ")}
                            </p>
                          </div>
                        </div>
                      )}
                      {waLink && (
                        <div className="flex items-start gap-3 pt-2 border-t border-border">
                          <MessageCircle className="h-4 w-4 text-[#336400] dark:text-primary mt-0.5 shrink-0" />
                          <div>
                            <p className="text-xs text-muted-foreground">WhatsApp Panitia</p>
                            <a
                              href={waLink}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="font-medium text-[#336400] dark:text-primary hover:underline"
                            >
                              {sekolah.whatsapp}
                            </a>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Pilihan Program & Sisa Kuota */}
            <section className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-12 space-y-6">
              <div className="space-y-1">
                <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-foreground">
                  Pilihan Program & Sisa Kuota Real-Time
                </h2>
                <p className="text-sm text-muted-foreground">
                  Kuota diperbarui otomatis setiap ada pendaftaran baru yang masuk.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {programs.map((p) => {
                  const pct = p.kuota_maks > 0 ? Math.min(100, Math.round((p.terisi / p.kuota_maks) * 100)) : 0;
                  const almostFull = !p.is_full && p.sisa_kursi <= 5;
                  return (
                    <div
                      key={p.id_kuota}
                      className={cn(
                        "rounded-xl border p-6 flex flex-col justify-between gap-4 bg-card",
                        almostFull ? "border-[#5ea500]" : "border-border"
                      )}
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-base font-semibold text-foreground">{p.nama_program}</h3>
                          <Badge
                            variant="secondary"
                            className={cn(
                              "shrink-0 rounded-full text-xs font-medium",
                              p.is_full
                                ? "bg-muted text-muted-foreground"
                                : "bg-[#e2f6d4] text-[#336400] dark:bg-primary/20 dark:text-primary"
                            )}
                          >
                            {p.is_full ? "Daftar Tunggu" : almostFull ? "Hampir Penuh" : "Tersedia"}
                          </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground leading-relaxed">
                          {p.deskripsi_singkat || "Program pembinaan tahsin dan tahfidz Al-Quran terarah."}
                        </p>
                      </div>

                      <div className="space-y-2 pt-2">
                        <Progress value={pct} className="h-1.5" />
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-muted-foreground">
                            {p.terisi} / {p.kuota_maks} terisi
                          </span>
                          <span
                            className={cn(
                              "font-semibold",
                              p.is_full ? "text-muted-foreground" : "text-[#336400] dark:text-primary"
                            )}
                          >
                            {p.is_full
                              ? p.aktif_daftar_tunggu
                                ? `Antrean #${p.waitlist_count + 1} tersedia`
                                : "Kuota Penuh"
                              : `Sisa ${p.sisa_kursi} kursi`}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* 4 Tahap Pendaftaran */}
            <section className="border-t border-border bg-muted/20">
              <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-5">
                <h2 className="text-lg sm:text-xl font-semibold text-foreground">
                  Alur Pendaftaran dalam 4 Tahap Singkat
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {[
                    { n: "Tahap 1", t: "Isi Formulir 3 Langkah", d: "Lengkapi biodata, kontak WA wali, dan unggah foto berkas." },
                    { n: "Tahap 2", t: "Verifikasi Berkas", d: "Panitia memeriksa dokumen dan mengirim konfirmasi via WA." },
                    { n: "Tahap 3", t: "Tes Penempatan Bacaan", d: "Pemetaan bacaan & hafalan awal secara tatap muka atau online." },
                    { n: "Tahap 4", t: "Pengumuman & Halaqah", d: "Pengumuman resmi via WA beserta info halaqah dan Portal Wali." },
                  ].map((s) => (
                    <div key={s.n} className="rounded-xl border border-border bg-card p-5 space-y-1.5">
                      <p className="text-xs font-semibold text-[#336400] dark:text-primary flex items-center gap-1.5">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {s.n}
                      </p>
                      <h3 className="text-sm font-semibold text-foreground">{s.t}</h3>
                      <p className="text-xs text-muted-foreground leading-relaxed">{s.d}</p>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          </>
        )}
      </main>

      {/* Mobile Sticky CTA */}
      {wave && (
        <div className="sm:hidden sticky bottom-0 border-t border-border bg-background p-4">
          <Button asChild className="w-full h-11">
            <Link to={`/ppdb/${slug}/daftar`}>Daftar Sekarang (3 Langkah)</Link>
          </Button>
        </div>
      )}
    </div>
  );
}
