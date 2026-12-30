import {
  Document,
  Page,
  Text,
  View,
  Image,
  StyleSheet,
} from "@react-pdf/renderer";
import { format } from "date-fns";
import { id as idLocale } from "date-fns/locale";
import type { Sekolah } from "@/types/domain/sekolah";
import type { RaporItem } from "../api/evaluasiService";

interface RaporPdfTemplateProps {
  rapor: RaporItem;
  sekolah?: Sekolah | null;
  logoSrc?: string;
  generatedAt: string;
}

const styles = StyleSheet.create({
  page: {
    fontFamily: "Helvetica",
    fontSize: 9.5,
    paddingTop: 32,
    paddingBottom: 42,
    paddingHorizontal: 36,
    color: "#1e293b",
    backgroundColor: "#ffffff",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    borderBottomWidth: 2,
    borderBottomColor: "#047857",
    paddingBottom: 12,
    marginBottom: 18,
  },
  logo: {
    width: 52,
    height: 52,
    objectFit: "contain",
    marginRight: 12,
  },
  headerMain: {
    flex: 1,
    alignItems: "center",
  },
  schoolName: {
    fontSize: 14,
    fontFamily: "Helvetica-Bold",
    color: "#064e3b",
    textAlign: "center",
    marginBottom: 2,
  },
  schoolDetails: {
    fontSize: 8,
    color: "#475569",
    textAlign: "center",
    marginBottom: 4,
  },
  docTitle: {
    fontSize: 12,
    fontFamily: "Helvetica-Bold",
    color: "#0f172a",
    textAlign: "center",
    marginTop: 2,
  },
  periodText: {
    fontSize: 8.5,
    color: "#64748b",
    textAlign: "center",
    marginTop: 1,
  },
  infoBox: {
    backgroundColor: "#f8fafc",
    borderWidth: 1,
    borderColor: "#cbd5e1",
    borderRadius: 6,
    padding: 12,
    marginBottom: 16,
    flexDirection: "row",
    justifyContent: "space-between",
  },
  infoCol: {
    width: "48%",
  },
  infoRow: {
    marginBottom: 6,
  },
  infoLabel: {
    fontSize: 7.5,
    color: "#64748b",
    marginBottom: 1,
    textTransform: "uppercase",
  },
  infoValue: {
    fontSize: 9.5,
    fontFamily: "Helvetica-Bold",
    color: "#0f172a",
  },
  sectionTitle: {
    fontSize: 10,
    fontFamily: "Helvetica-Bold",
    color: "#047857",
    marginBottom: 8,
    marginTop: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#d1fae5",
    paddingBottom: 3,
  },
  grid: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  statCard: {
    width: "32%",
    borderWidth: 1,
    borderColor: "#e2e8f0",
    borderRadius: 6,
    padding: 10,
    backgroundColor: "#ffffff",
  },
  statLabel: {
    fontSize: 7.5,
    color: "#64748b",
    marginBottom: 3,
  },
  statValue: {
    fontSize: 14,
    fontFamily: "Helvetica-Bold",
    color: "#0f172a",
    marginBottom: 2,
  },
  statSub: {
    fontSize: 7.5,
    color: "#475569",
  },
  table: {
    borderWidth: 1,
    borderColor: "#e2e8f0",
    borderRadius: 4,
    marginBottom: 12,
  },
  tableRow: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "#e2e8f0",
    paddingVertical: 6,
    paddingHorizontal: 10,
  },
  tableRowLast: {
    flexDirection: "row",
    paddingVertical: 6,
    paddingHorizontal: 10,
  },
  tableKey: {
    width: "45%",
    color: "#475569",
  },
  tableVal: {
    width: "55%",
    fontFamily: "Helvetica-Bold",
    color: "#0f172a",
  },
  noteBox: {
    borderWidth: 1,
    borderColor: "#e2e8f0",
    backgroundColor: "#f8fafc",
    borderRadius: 6,
    padding: 10,
    marginBottom: 10,
  },
  noteTitle: {
    fontSize: 8.5,
    fontFamily: "Helvetica-Bold",
    color: "#334155",
    marginBottom: 4,
  },
  noteText: {
    fontSize: 9,
    color: "#1e293b",
    lineHeight: 1.45,
  },
  signRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 28,
    paddingHorizontal: 16,
  },
  signBox: {
    width: "38%",
    alignItems: "center",
  },
  signSpace: {
    height: 44,
  },
  signLine: {
    width: "100%",
    borderTopWidth: 1,
    borderTopColor: "#64748b",
    paddingTop: 4,
    alignItems: "center",
  },
  signLabel: {
    fontSize: 8,
    color: "#475569",
  },
  signName: {
    fontSize: 9,
    fontFamily: "Helvetica-Bold",
    color: "#0f172a",
  },
  footer: {
    position: "absolute",
    bottom: 18,
    left: 36,
    right: 36,
    flexDirection: "row",
    justifyContent: "space-between",
    fontSize: 7.5,
    color: "#94a3b8",
    borderTopWidth: 1,
    borderTopColor: "#e2e8f0",
    paddingTop: 6,
  },
});

function formatDateSafe(raw?: string | null): string {
  if (!raw) return "-";
  const d = new Date(raw);
  return Number.isNaN(d.getTime())
    ? raw
    : format(d, "dd MMMM yyyy", { locale: idLocale });
}

export function RaporPdfTemplate({
  rapor,
  sekolah,
  logoSrc,
  generatedAt,
}: RaporPdfTemplateProps) {
  const snap = rapor.data_snapshot;
  const schoolName = sekolah?.nama_sekolah || "Halaqah ID";
  const periodLabel = `${formatDateSafe(rapor.periode_awal)} – ${formatDateSafe(rapor.periode_akhir)}`;

  return (
    <Document
      title={`${rapor.judul} — ${snap?.santri_info?.nama_santri || "Santri"}`}
      author={schoolName}
      subject="Rapor Hafalan Al-Quran Santri"
    >
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          {logoSrc ? <Image src={logoSrc} style={styles.logo} /> : null}
          <View style={styles.headerMain}>
            <Text style={styles.schoolName}>{schoolName}</Text>
            {sekolah ? (
              <Text style={styles.schoolDetails}>
                {[sekolah.alamat, sekolah.kota, sekolah.provinsi]
                  .filter(Boolean)
                  .join(" · ")}
              </Text>
            ) : null}
            <Text style={styles.docTitle}>{rapor.judul}</Text>
            <Text style={styles.periodText}>Periode: {periodLabel}</Text>
          </View>
          {logoSrc ? <View style={{ width: 52 }} /> : null}
        </View>

        <View style={styles.infoBox}>
          <View style={styles.infoCol}>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Nama Santri</Text>
              <Text style={styles.infoValue}>
                {snap?.santri_info?.nama_santri || "-"}
              </Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Nomor Induk Santri (NIS)</Text>
              <Text style={styles.infoValue}>
                {snap?.santri_info?.nomor_induk_santri || "-"}
              </Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Status Rapor</Text>
              <Text style={styles.infoValue}>
                {rapor.is_published ? "Diterbitkan (Resmi)" : rapor.status}
              </Text>
            </View>
          </View>
          <View style={styles.infoCol}>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Halaqah</Text>
              <Text style={styles.infoValue}>
                {snap?.santri_info?.nama_halaqah || "-"}
              </Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Muhafiz / Pembimbing</Text>
              <Text style={styles.infoValue}>
                {snap?.santri_info?.nama_muhafiz || "-"}
              </Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Semester / Tahun Ajaran</Text>
              <Text style={styles.infoValue}>
                {[snap?.periode?.semester, snap?.periode?.tahun_ajaran]
                  .filter(Boolean)
                  .join(" · ") || "-"}
              </Text>
            </View>
          </View>
        </View>

        <Text style={styles.sectionTitle}>Ringkasan Capaian Periode</Text>
        <View style={styles.grid}>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>Total Setoran</Text>
            <Text style={styles.statValue}>
              {snap?.total_setoran_periode?.jumlah_setoran ?? 0}x
            </Text>
            <Text style={styles.statSub}>
              {snap?.total_setoran_periode?.total_halaman ?? 0} halaman ·{" "}
              {snap?.total_setoran_periode?.total_ayat ?? 0} ayat
            </Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>Persentase Kehadiran</Text>
            <Text style={styles.statValue}>
              {snap?.kehadiran?.persentase_kehadiran ?? 0}%
            </Text>
            <Text style={styles.statSub}>
              {snap?.kehadiran?.hadir ?? 0} /{" "}
              {snap?.kehadiran?.total_pertemuan ?? 0} pertemuan hadir
            </Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>Progres Hafalan</Text>
            <Text style={styles.statValue}>
              {snap?.progress_hafalan?.total_persentase ?? 0}%
            </Text>
            <Text style={styles.statSub}>
              Surah terakhir: {snap?.progress_hafalan?.surat_terakhir || "-"}
            </Text>
          </View>
        </View>

        <Text style={styles.sectionTitle}>Rincian Penilaian &amp; Kehadiran</Text>
        <View style={styles.table}>
          <View style={styles.tableRow}>
            <Text style={styles.tableKey}>Rata-rata Nilai Keseluruhan</Text>
            <Text style={styles.tableVal}>
              {snap?.rata_rata_nilai?.nilai_keseluruhan ?? "-"}
            </Text>
          </View>
          <View style={styles.tableRow}>
            <Text style={styles.tableKey}>Predikat</Text>
            <Text style={styles.tableVal}>
              {snap?.rata_rata_nilai?.predikat || "-"}
            </Text>
          </View>
          <View style={styles.tableRow}>
            <Text style={styles.tableKey}>Nilai Setoran / Nilai Ujian</Text>
            <Text style={styles.tableVal}>
              {snap?.rata_rata_nilai?.nilai_setoran ?? "-"} /{" "}
              {snap?.rata_rata_nilai?.nilai_ujian ?? "-"}
            </Text>
          </View>
          <View style={styles.tableRow}>
            <Text style={styles.tableKey}>Rata-rata Taqwim (Kesalahan)</Text>
            <Text style={styles.tableVal}>
              {snap?.rata_rata_nilai?.rata_taqwim ?? "-"} (Total:{" "}
              {snap?.rata_rata_nilai?.total_kesalahan ?? 0})
            </Text>
          </View>
          <View style={styles.tableRowLast}>
            <Text style={styles.tableKey}>Rincian Absensi (H / S / I / A)</Text>
            <Text style={styles.tableVal}>
              {snap?.kehadiran?.hadir ?? 0} / {snap?.kehadiran?.sakit ?? 0} /{" "}
              {snap?.kehadiran?.izin ?? 0} / {snap?.kehadiran?.alpa ?? 0}
            </Text>
          </View>
        </View>

        {snap?.hasil_ujian?.list && snap.hasil_ujian.list.length > 0 ? (
          <>
            <Text style={styles.sectionTitle}>
              Rincian Hasil Ujian ({snap.hasil_ujian.total_ujian_lulus ?? 0}/
              {snap.hasil_ujian.total_ujian_diikuti ?? snap.hasil_ujian.list.length} lulus)
            </Text>
            <View style={styles.table}>
              <View style={[styles.tableRow, { backgroundColor: "#f8fafc" }]}>
                <Text style={{ width: "30%", fontFamily: "Helvetica-Bold", fontSize: 8 }}>Ujian</Text>
                <Text style={{ width: "16%", fontFamily: "Helvetica-Bold", fontSize: 8 }}>Tanggal</Text>
                <Text style={{ width: "16%", fontFamily: "Helvetica-Bold", fontSize: 8 }}>Percobaan</Text>
                <Text style={{ width: "10%", fontFamily: "Helvetica-Bold", fontSize: 8, textAlign: "right" }}>Nilai</Text>
                <Text style={{ width: "16%", fontFamily: "Helvetica-Bold", fontSize: 8 }}>Predikat</Text>
                <Text style={{ width: "12%", fontFamily: "Helvetica-Bold", fontSize: 8, textAlign: "center" }}>Status</Text>
              </View>
              {snap.hasil_ujian.list.map((u, idx) => (
                <View
                  key={u.id_hasil}
                  style={idx === snap.hasil_ujian!.list.length - 1 ? styles.tableRowLast : styles.tableRow}
                >
                  <Text style={{ width: "30%", fontSize: 8 }}>{u.judul_jadwal || `Ujian #${u.id_jadwal}`}</Text>
                  <Text style={{ width: "16%", fontSize: 8 }}>{u.tanggal_ujian ? u.tanggal_ujian.slice(0, 10) : "-"}</Text>
                  <Text style={{ width: "16%", fontSize: 8 }}>
                    {u.tipe_percobaan || "UTAMA"}
                    {(u.jumlah_percobaan ?? 1) > 1 ? ` (${u.jumlah_percobaan}x)` : ""}
                  </Text>
                  <Text style={{ width: "10%", fontSize: 8, textAlign: "right", fontFamily: "Helvetica-Bold" }}>
                    {u.nilai_akhir}
                  </Text>
                  <Text style={{ width: "16%", fontSize: 8 }}>{u.predikat}</Text>
                  <Text style={{ width: "12%", fontSize: 8, textAlign: "center" }}>
                    {u.is_lulus ? "Lulus" : "Remedial"}
                  </Text>
                </View>
              ))}
            </View>
          </>
        ) : null}

        {rapor.catatan_muhafiz ? (
          <View style={styles.noteBox}>
            <Text style={styles.noteTitle}>Catatan Muhafiz</Text>
            <Text style={styles.noteText}>{rapor.catatan_muhafiz}</Text>
          </View>
        ) : null}

        {rapor.catatan_wali ? (
          <View style={styles.noteBox}>
            <Text style={styles.noteTitle}>Catatan untuk Wali Santri</Text>
            <Text style={styles.noteText}>{rapor.catatan_wali}</Text>
          </View>
        ) : null}

        <View style={styles.signRow}>
          <View style={styles.signBox}>
            <Text style={styles.signLabel}>Wali Santri</Text>
            <View style={styles.signSpace} />
            <View style={styles.signLine}>
              <Text style={styles.signName}>( ___________________ )</Text>
            </View>
          </View>
          <View style={styles.signBox}>
            <Text style={styles.signLabel}>Muhafiz / Pembimbing</Text>
            <View style={styles.signSpace} />
            <View style={styles.signLine}>
              <Text style={styles.signName}>
                {snap?.santri_info?.nama_muhafiz || "( ___________________ )"}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.footer} fixed>
          <Text>{schoolName} · Dokumen Rapor Hafalan Digital</Text>
          <Text>Dicetak pada: {generatedAt}</Text>
        </View>
      </Page>
    </Document>
  );
}
