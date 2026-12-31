import type { PrioritasPengumuman } from "../types";

export type AudienceScopeOption = "ALL" | "WALI_ALL" | "HALAQAH" | "SANTRI_ONE";

export interface PengumumanTemplate {
  id: string;
  label: string;
  judul: string;
  isi: string;
  prioritas: PrioritasPengumuman;
  is_pinned: boolean;
  audience: AudienceScopeOption;
}

export const PENGUMUMAN_TEMPLATES: PengumumanTemplate[] = [
  {
    id: "libur-jadwal",
    label: "Libur / Perubahan Jadwal",
    judul: "Pemberitahuan Perubahan Jadwal Halaqah",
    isi:
      "Assalamu'alaikum warahmatullahi wabarakatuh.\n\n" +
      "Kami sampaikan bahwa kegiatan halaqah pada [hari/tanggal] ditiadakan/dialihkan ke [waktu baru] dikarenakan [alasan].\n\n" +
      "Mohon santri tetap menjaga muraja'ah harian secara mandiri di rumah. Jazakumullahu khairan atas perhatian dan kerja samanya.",
    prioritas: "PENTING",
    is_pinned: true,
    audience: "ALL",
  },
  {
    id: "ujian-tasmi",
    label: "Jadwal Ujian / Tasmi'",
    judul: "Jadwal Ujian Tahfidz & Tasmi'",
    isi:
      "Assalamu'alaikum warahmatullahi wabarakatuh.\n\n" +
      "InsyaAllah ujian tahfidz/tasmi' akan dilaksanakan pada [hari/tanggal] pukul [jam] di [lokasi].\n\n" +
      "Mohon Bapak/Ibu wali santri membantu mendampingi persiapan dan doa agar ananda diberi kelancaran dan keberkahan.",
    prioritas: "PENTING",
    is_pinned: false,
    audience: "ALL",
  },
  {
    id: "pertemuan-wali",
    label: "Undangan Rapat Wali",
    judul: "Undangan Pertemuan & Pembagian Rapor Wali Santri",
    isi:
      "Assalamu'alaikum warahmatullahi wabarakatuh.\n\n" +
      "Dengan hormat, kami mengundang Bapak/Ibu wali santri untuk hadir pada pertemuan evaluasi dan pembagian rapor hafalan pada:\n" +
      "Hari/Tanggal: [isi tanggal]\n" +
      "Waktu: [isi waktu]\n" +
      "Tempat: [isi tempat]\n\n" +
      "Kehadiran Bapak/Ibu sangat berarti bagi perkembangan hafalan ananda.",
    prioritas: "PENTING",
    is_pinned: true,
    audience: "WALI_ALL",
  },
  {
    id: "himbauan-murajaah",
    label: "Himbauan Muraja'ah",
    judul: "Pengingat Muraja'ah Bersama di Rumah",
    isi:
      "Assalamu'alaikum warahmatullahi wabarakatuh.\n\n" +
      "Untuk menjaga kelancaran hafalan ananda pekan ini, kami mengajak Bapak/Ibu wali santri meluangkan waktu 15–20 menit setiap hari guna menyimak muraja'ah surat yang sedang dihafal.\n\n" +
      "Semoga Allah memudahkan langkah kita semua dalam mendampingi para penghafal Al-Qur'an.",
    prioritas: "NORMAL",
    is_pinned: false,
    audience: "WALI_ALL",
  },
  {
    id: "info-halaqah",
    label: "Pengumuman Halaqah",
    judul: "Informasi Khusus Kegiatan Halaqah",
    isi:
      "Assalamu'alaikum warahmatullahi wabarakatuh.\n\n" +
      "Kepada santri dan wali santri pada halaqah terkait, dimohon memperhatikan agenda berikut: [isi rincian agenda, waktu, dan perlengkapan yang perlu dibawa].\n\n" +
      "Apabila ananda berhalangan hadir, silakan ajukan izin melalui Portal Wali.",
    prioritas: "NORMAL",
    is_pinned: false,
    audience: "HALAQAH",
  },
];
