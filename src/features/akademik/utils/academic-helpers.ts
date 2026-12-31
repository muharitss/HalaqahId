export function suggestCurrentAcademicYear(referenceDate: Date = new Date()): {
  nama: string;
  tanggal_mulai: string;
  tanggal_selesai: string;
  is_aktif: boolean;
} {
  const year = referenceDate.getUTCFullYear();
  const month = referenceDate.getUTCMonth(); // 0-indexed: 6 = July
  const startYear = month >= 6 ? year : year - 1;
  const endYear = startYear + 1;

  return {
    nama: `${startYear}/${endYear}`,
    tanggal_mulai: `${startYear}-07-01`,
    tanggal_selesai: `${endYear}-06-30`,
    is_aktif: true,
  };
}

export function buildDefaultSemestersForYear(
  startDateStr: string,
  endDateStr: string
): Array<{ nama: string; tanggal_mulai: string; tanggal_selesai: string }> {
  const start = new Date(`${startDateStr.slice(0, 10)}T00:00:00.000Z`);
  const end = new Date(`${endDateStr.slice(0, 10)}T00:00:00.000Z`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || start >= end) {
    return [];
  }

  const midMs = Math.floor((start.getTime() + end.getTime()) / 2);
  const firstEnd = new Date(midMs);
  const secondStart = new Date(midMs + 86_400_000);

  return [
    {
      nama: "Semester Ganjil",
      tanggal_mulai: start.toISOString().slice(0, 10),
      tanggal_selesai: firstEnd.toISOString().slice(0, 10),
    },
    {
      nama: "Semester Genap",
      tanggal_mulai: secondStart.toISOString().slice(0, 10),
      tanggal_selesai: end.toISOString().slice(0, 10),
    },
  ];
}

export function isHolidayAlreadyRecorded(
  candidate: { tanggal: string; keterangan: string },
  existing: Array<{ tanggal: string; keterangan: string }>
): boolean {
  const candDate = candidate.tanggal.slice(0, 10);
  const candLabel = candidate.keterangan.trim().toLowerCase();
  return existing.some(
    (item) =>
      item.tanggal.slice(0, 10) === candDate &&
      item.keterangan.trim().toLowerCase() === candLabel
  );
}
