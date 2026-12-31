import {
  Document,
  Page,
  Text,
  View,
  Image,
  Svg,
  Rect,
  StyleSheet,
} from "@react-pdf/renderer";
import { format } from "date-fns";
import { id as idLocale } from "date-fns/locale";
import type { Sekolah } from "@/types/domain/sekolah";
import type { IjazahItem } from "../api/evaluasiService";
import { generateQrMatrix } from "../utils/qrMatrix";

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
    padding: 26,
    backgroundColor: "#ffffff",
    color: "#09090b",
  },
  outerBorder: {
    flex: 1,
    borderWidth: 2.5,
    borderColor: "#336400",
    padding: 6,
  },
  innerBorder: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#5ea500",
    paddingVertical: 24,
    paddingHorizontal: 44,
    alignItems: "center",
    justifyContent: "space-between",
  },
  header: {
    alignItems: "center",
  },
  logo: {
    width: 52,
    height: 52,
    objectFit: "contain",
    marginBottom: 8,
  },
  schoolName: {
    fontSize: 12,
    fontFamily: "Helvetica-Bold",
    color: "#09090b",
    textTransform: "uppercase",
    letterSpacing: 1.4,
  },
  schoolMeta: {
    fontSize: 8.5,
    color: "#71717b",
    marginTop: 2,
  },
  divider: {
    width: 120,
    borderBottomWidth: 1,
    borderBottomColor: "#e4e4e7",
    marginVertical: 10,
  },
  title: {
    fontSize: 26,
    fontFamily: "Helvetica-Bold",
    color: "#336400",
    letterSpacing: 1.6,
  },
  subtitle: {
    fontSize: 10,
    color: "#71717b",
    marginTop: 4,
    textTransform: "uppercase",
    letterSpacing: 1.1,
  },
  nomorBadge: {
    marginTop: 8,
    paddingVertical: 3,
    paddingHorizontal: 12,
    borderRadius: 999,
    backgroundColor: "#e2f6d4",
  },
  nomor: {
    fontSize: 9,
    color: "#336400",
    fontFamily: "Helvetica-Bold",
  },
  body: {
    alignItems: "center",
    width: "100%",
    marginVertical: 6,
  },
  grantText: {
    fontSize: 10.5,
    color: "#71717b",
    marginBottom: 8,
  },
  santriName: {
    fontSize: 26,
    fontFamily: "Helvetica-Bold",
    color: "#09090b",
    paddingBottom: 6,
    paddingHorizontal: 32,
    textAlign: "center",
  },
  accentRule: {
    width: 64,
    height: 2,
    backgroundColor: "#5ea500",
    marginBottom: 8,
  },
  santriNis: {
    fontSize: 8.5,
    color: "#71717b",
    marginBottom: 12,
  },
  description: {
    fontSize: 11,
    color: "#09090b",
    textAlign: "center",
    lineHeight: 1.6,
    maxWidth: 580,
  },
  highlight: {
    fontFamily: "Helvetica-Bold",
    color: "#336400",
  },
  footer: {
    width: "100%",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: "#e4e4e7",
  },
  verifyBox: {
    width: "56%",
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  qrFrame: {
    padding: 4,
    borderWidth: 1,
    borderColor: "#e4e4e7",
    backgroundColor: "#ffffff",
  },
  verifyTextBox: {
    flex: 1,
  },
  verifyLabel: {
    fontSize: 8,
    fontFamily: "Helvetica-Bold",
    color: "#09090b",
    textTransform: "uppercase",
    marginBottom: 2,
  },
  verifyHint: {
    fontSize: 7.5,
    color: "#71717b",
    marginBottom: 3,
  },
  verifyUrl: {
    fontSize: 7,
    color: "#336400",
  },
  signBox: {
    width: "34%",
    alignItems: "center",
  },
  dateText: {
    fontSize: 9,
    color: "#71717b",
    marginBottom: 3,
  },
  signTitle: {
    fontSize: 9,
    color: "#09090b",
  },
  signSpace: {
    height: 42,
  },
  signLine: {
    width: "100%",
    borderTopWidth: 1,
    borderTopColor: "#09090b",
    paddingTop: 4,
    alignItems: "center",
  },
  signName: {
    fontSize: 10,
    fontFamily: "Helvetica-Bold",
    color: "#09090b",
  },
});

function formatIssuedDate(raw?: string): string {
  if (!raw) return "—";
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
  const schoolName = sekolah?.nama_sekolah || "HalaqahId";
  const resolvedSantri = ijazah.santri?.nama_santri || santriName;
  const nis = ijazah.santri?.nomor_induk_santri;
  const signerName =
    ijazah.penandatangan?.name ||
    sekolah?.kepala_sekolah ||
    "Pimpinan Lembaga";
  const signerTitle = sekolah?.jabatan_kepala || "Penandatangan Resmi";
  const qrMatrix = generateQrMatrix(verifyUrl);

  const qrSize = 64;
  const moduleCount = qrMatrix ? qrMatrix.length : 0;
  const quiet = 2;
  const cell = moduleCount > 0 ? qrSize / (moduleCount + quiet * 2) : 0;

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
              {sekolah?.kota ? (
                <Text style={styles.schoolMeta}>{sekolah.kota}</Text>
              ) : null}
              <View style={styles.divider} />
              <Text style={styles.title}>SYAHADAH &amp; IJAZAH TAHFIDZ</Text>
              <Text style={styles.subtitle}>
                Sertifikat Resmi Kelulusan Hafalan Al-Quran
              </Text>
              <View style={styles.nomorBadge}>
                <Text style={styles.nomor}>Nomor: {ijazah.nomor_ijazah}</Text>
              </View>
            </View>

            <View style={styles.body}>
              <Text style={styles.grantText}>
                Dengan penuh rasa syukur diberikan kepada:
              </Text>
              <Text style={styles.santriName}>{resolvedSantri}</Text>
              <View style={styles.accentRule} />
              {nis ? <Text style={styles.santriNis}>NIS: {nis}</Text> : null}
              <Text style={styles.description}>
                Telah menyelesaikan dan dinyatakan lulus ujian hafalan Al-Quran
                sebanyak{" "}
                <Text style={styles.highlight}>{ijazah.total_juz} Juz</Text>{" "}
                dengan predikat{" "}
                <Text style={styles.highlight}>{ijazah.predikat}</Text> di{" "}
                {schoolName}. Semoga hafalan Al-Quran senantiasa terjaga dalam
                dada, diamalkan, dan membawa keberkahan bagi umat.
              </Text>
            </View>

            <View style={styles.footer}>
              <View style={styles.verifyBox}>
                {qrMatrix ? (
                  <View style={styles.qrFrame}>
                    <Svg width={qrSize} height={qrSize} viewBox={`0 0 ${qrSize} ${qrSize}`}>
                      <Rect x={0} y={0} width={qrSize} height={qrSize} fill="#ffffff" />
                      {qrMatrix.map((row, r) =>
                        row.map((dark, c) =>
                          dark ? (
                            <Rect
                              key={`${r}-${c}`}
                              x={(c + quiet) * cell}
                              y={(r + quiet) * cell}
                              width={cell + 0.08}
                              height={cell + 0.08}
                              fill="#09090b"
                            />
                          ) : null
                        )
                      )}
                    </Svg>
                  </View>
                ) : null}
                <View style={styles.verifyTextBox}>
                  <Text style={styles.verifyLabel}>
                    Verifikasi Keaslian Digital
                  </Text>
                  <Text style={styles.verifyHint}>
                    Pindai kode QR atau kunjungi tautan resmi berikut untuk memvalidasi keabsahan ijazah.
                  </Text>
                  <Text style={styles.verifyUrl}>{verifyUrl}</Text>
                </View>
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
