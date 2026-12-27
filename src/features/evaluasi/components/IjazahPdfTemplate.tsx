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
import type { IjazahItem } from "../api/evaluasiService";

interface IjazahPdfTemplateProps {
  ijazah: IjazahItem;
  santriName: string;
  sekolah?: Sekolah | null;
  logoSrc?: string;
  verifyUrl: string;
}

const styles = StyleSheet.create({
  page: {
    fontFamily: "Helvetica",
    padding: 28,
    backgroundColor: "#fdfcf8",
    color: "#1e293b",
  },
  outerBorder: {
    flex: 1,
    borderWidth: 3,
    borderColor: "#047857",
    padding: 8,
  },
  innerBorder: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#b45309",
    paddingVertical: 28,
    paddingHorizontal: 46,
    alignItems: "center",
    justifyContent: "space-between",
  },
  header: {
    alignItems: "center",
  },
  logo: {
    width: 58,
    height: 58,
    objectFit: "contain",
    marginBottom: 8,
  },
  schoolName: {
    fontSize: 13,
    fontFamily: "Helvetica-Bold",
    color: "#064e3b",
    textTransform: "uppercase",
    letterSpacing: 1.5,
  },
  title: {
    fontSize: 28,
    fontFamily: "Helvetica-Bold",
    color: "#047857",
    marginTop: 10,
    letterSpacing: 2,
  },
  subtitle: {
    fontSize: 11,
    color: "#b45309",
    marginTop: 4,
    textTransform: "uppercase",
    letterSpacing: 1.2,
  },
  nomor: {
    fontSize: 10,
    color: "#475569",
    marginTop: 6,
  },
  body: {
    alignItems: "center",
    width: "100%",
    marginVertical: 8,
  },
  grantText: {
    fontSize: 11,
    color: "#334155",
    marginBottom: 8,
  },
  santriName: {
    fontSize: 26,
    fontFamily: "Helvetica-Bold",
    color: "#0f172a",
    borderBottomWidth: 1.5,
    borderBottomColor: "#047857",
    paddingBottom: 6,
    paddingHorizontal: 28,
    marginBottom: 14,
    textAlign: "center",
  },
  description: {
    fontSize: 11.5,
    color: "#334155",
    textAlign: "center",
    lineHeight: 1.55,
    maxWidth: 560,
  },
  highlight: {
    fontFamily: "Helvetica-Bold",
    color: "#047857",
  },
  footer: {
    width: "100%",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    marginTop: 12,
  },
  verifyBox: {
    width: "52%",
  },
  verifyLabel: {
    fontSize: 8,
    color: "#64748b",
    textTransform: "uppercase",
    marginBottom: 2,
  },
  verifyUrl: {
    fontSize: 7.5,
    color: "#334155",
  },
  signBox: {
    width: "34%",
    alignItems: "center",
  },
  dateText: {
    fontSize: 9.5,
    color: "#334155",
    marginBottom: 4,
  },
  signTitle: {
    fontSize: 9,
    color: "#64748b",
  },
  signSpace: {
    height: 44,
  },
  signLine: {
    width: "100%",
    borderTopWidth: 1,
    borderTopColor: "#475569",
    paddingTop: 4,
    alignItems: "center",
  },
  signName: {
    fontSize: 10.5,
    fontFamily: "Helvetica-Bold",
    color: "#0f172a",
  },
});

function formatIssuedDate(raw?: string): string {
  if (!raw) return "-";
  const d = new Date(raw);
  return Number.isNaN(d.getTime())
    ? raw
    : format(d, "dd MMMM yyyy", { locale: idLocale });
}

export function IjazahPdfTemplate({
  ijazah,
  santriName,
  sekolah,
  logoSrc,
  verifyUrl,
}: IjazahPdfTemplateProps) {
  const schoolName = sekolah?.nama_sekolah || "Halaqah ID";
  const resolvedSantri = ijazah.santri?.nama_santri || santriName;
  const signerName =
    ijazah.penandatangan?.name ||
    sekolah?.kepala_sekolah ||
    "Pimpinan Lembaga";
  const signerTitle = sekolah?.jabatan_kepala || "Penandatangan Resmi";

  return (
    <Document
      title={`Ijazah Tahfidz — ${ijazah.nomor_ijazah}`}
      author={schoolName}
      subject="Syahadah & Ijazah Tahfidz Al-Quran"
    >
      <Page size="A4" orientation="landscape" style={styles.page}>
        <View style={styles.outerBorder}>
          <View style={styles.innerBorder}>
            <View style={styles.header}>
              {logoSrc ? <Image src={logoSrc} style={styles.logo} /> : null}
              <Text style={styles.schoolName}>{schoolName}</Text>
              <Text style={styles.title}>SYAHADAH &amp; IJAZAH TAHFIDZ</Text>
              <Text style={styles.subtitle}>
                Sertifikat Kelulusan Hafalan Al-Quran
              </Text>
              <Text style={styles.nomor}>Nomor: {ijazah.nomor_ijazah}</Text>
            </View>

            <View style={styles.body}>
              <Text style={styles.grantText}>
                Dengan penuh rasa syukur dan bangga diberikan kepada:
              </Text>
              <Text style={styles.santriName}>{resolvedSantri}</Text>
              <Text style={styles.description}>
                Telah berhasil menyelesaikan dan lulus ujian hafalan Al-Quran
                sebanyak{" "}
                <Text style={styles.highlight}>{ijazah.total_juz} Juz</Text>{" "}
                dengan predikat{" "}
                <Text style={styles.highlight}>{ijazah.predikat}</Text> di{" "}
                {schoolName}. Semoga ilmu dan hafalan Al-Quran senantiasa
                terjaga serta membawa keberkahan.
              </Text>
            </View>

            <View style={styles.footer}>
              <View style={styles.verifyBox}>
                <Text style={styles.verifyLabel}>
                  Verifikasi Keaslian Sertifikat
                </Text>
                <Text style={styles.verifyUrl}>{verifyUrl}</Text>
              </View>
              <View style={styles.signBox}>
                <Text style={styles.dateText}>
                  {sekolah?.kota ? `${sekolah.kota}, ` : ""}
                  {formatIssuedDate(ijazah.tanggal_diterbitkan)}
                </Text>
                <Text style={styles.signTitle}>{signerTitle}</Text>
                <View style={styles.signSpace} />
                <View style={styles.signLine}>
                  <Text style={styles.signName}>{signerName}</Text>
                </View>
              </View>
            </View>
          </View>
        </View>
      </Page>
    </Document>
  );
}
