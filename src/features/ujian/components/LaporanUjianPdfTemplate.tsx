import { Document, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import type { ExamReportSummary, RubrikComparisonItem } from "@/features/setoran/api/ujian-api";

interface LaporanUjianPdfTemplateProps {
  schoolName: string;
  generatedAt: string;
  summary: ExamReportSummary;
  rubrikComparison: RubrikComparisonItem[];
  rows: any[];
}

const styles = StyleSheet.create({
  page: {
    fontFamily: "Helvetica",
    fontSize: 9,
    padding: 32,
    color: "#18181b",
  },
  title: { fontSize: 14, fontFamily: "Helvetica-Bold", marginBottom: 2 },
  subtitle: { fontSize: 8.5, color: "#71717b", marginBottom: 14 },
  kpiRow: { flexDirection: "row", gap: 8, marginBottom: 14 },
  kpiCard: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#e4e4e7",
    borderRadius: 4,
    padding: 8,
  },
  kpiLabel: { fontSize: 7.5, color: "#71717b", marginBottom: 2 },
  kpiValue: { fontSize: 13, fontFamily: "Helvetica-Bold" },
  sectionTitle: { fontSize: 10, fontFamily: "Helvetica-Bold", marginTop: 8, marginBottom: 6 },
  table: { borderWidth: 1, borderColor: "#e4e4e7", borderRadius: 4 },
  row: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "#e4e4e7",
    paddingVertical: 5,
    paddingHorizontal: 6,
  },
  headRow: {
    flexDirection: "row",
    backgroundColor: "#f4f4f5",
    borderBottomWidth: 1,
    borderBottomColor: "#e4e4e7",
    paddingVertical: 5,
    paddingHorizontal: 6,
    fontFamily: "Helvetica-Bold",
  },
  colName: { width: "24%" },
  colJadwal: { width: "24%" },
  colAttempt: { width: "12%" },
  colScore: { width: "12%", textAlign: "right" },
  colPredikat: { width: "16%" },
  colStatus: { width: "12%", textAlign: "center" },
});

export function LaporanUjianPdfTemplate({
  schoolName,
  generatedAt,
  summary,
  rubrikComparison,
  rows,
}: LaporanUjianPdfTemplateProps) {
  return (
    <Document title={`Laporan Ujian Tahfidz — ${schoolName}`}>
      <Page size="A4" style={styles.page}>
        <Text style={styles.title}>Laporan Hasil Ujian Tahfidz</Text>
        <Text style={styles.subtitle}>
          {schoolName} · Dicetak {generatedAt}
        </Text>

        <View style={styles.kpiRow}>
          <View style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>Santri unik teruji</Text>
            <Text style={styles.kpiValue}>{summary.total_santri_unik}</Text>
          </View>
          <View style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>Tingkat kelulusan</Text>
            <Text style={styles.kpiValue}>{summary.persentase_kelulusan}%</Text>
          </View>
          <View style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>Perlu remedial</Text>
            <Text style={styles.kpiValue}>{summary.tidak_lulus}</Text>
          </View>
          <View style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>Rata-rata nilai</Text>
            <Text style={styles.kpiValue}>{summary.rata_rata_nilai}</Text>
          </View>
        </View>

        {rubrikComparison.length > 0 && (
          <>
            <Text style={styles.sectionTitle}>Perbandingan Capaian Kriteria Rubrik</Text>
            <View style={[styles.table, { marginBottom: 12 }]}>
              <View style={styles.headRow}>
                <Text style={{ width: "50%" }}>Kriteria</Text>
                <Text style={{ width: "15%", textAlign: "right" }}>Bobot</Text>
                <Text style={{ width: "18%", textAlign: "right" }}>Rata-rata</Text>
                <Text style={{ width: "17%", textAlign: "right" }}>Capaian</Text>
              </View>
              {rubrikComparison.map((k) => (
                <View key={k.id_kriteria} style={styles.row}>
                  <Text style={{ width: "50%" }}>{k.nama}</Text>
                  <Text style={{ width: "15%", textAlign: "right" }}>{k.bobot}%</Text>
                  <Text style={{ width: "18%", textAlign: "right" }}>
                    {k.rata_rata} / {k.skala_max}
                  </Text>
                  <Text style={{ width: "17%", textAlign: "right" }}>{k.persentase}%</Text>
                </View>
              ))}
            </View>
          </>
        )}

        <Text style={styles.sectionTitle}>Daftar Hasil Penilaian ({rows.length} percobaan)</Text>
        <View style={styles.table}>
          <View style={styles.headRow}>
            <Text style={styles.colName}>Santri</Text>
            <Text style={styles.colJadwal}>Jadwal</Text>
            <Text style={styles.colAttempt}>Percobaan</Text>
            <Text style={styles.colScore}>Nilai</Text>
            <Text style={styles.colPredikat}>Predikat</Text>
            <Text style={styles.colStatus}>Status</Text>
          </View>
          {rows.map((r: any) => (
            <View key={r.id_hasil} style={styles.row}>
              <Text style={styles.colName}>{r.santri?.nama_santri || "-"}</Text>
              <Text style={styles.colJadwal}>{r.jadwal?.judul_jadwal || "-"}</Text>
              <Text style={styles.colAttempt}>{r.tipe_percobaan || "UTAMA"}</Text>
              <Text style={styles.colScore}>{r.nilai_akhir}</Text>
              <Text style={styles.colPredikat}>{r.predikat}</Text>
              <Text style={styles.colStatus}>{r.is_lulus ? "Lulus" : "Remedial"}</Text>
            </View>
          ))}
        </View>
      </Page>
    </Document>
  );
}
