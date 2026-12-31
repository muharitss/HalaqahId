import { isKepalaRole, Role } from "@/types/domain/enums";
import type {
  NotifikasiItem,
  NotificationCategory,
  PengumumanTarget,
} from "../types";

export interface NotificationTargetRoute {
  path: string;
  label: string;
}

export interface GroupedNotifications {
  category: NotificationCategory;
  label: string;
  unreadCount: number;
  items: NotifikasiItem[];
}

const CATEGORY_ORDER: NotificationCategory[] = [
  "IZIN",
  "PENGUMUMAN",
  "SETORAN",
  "ABSENSI",
  "LAINNYA",
];

const CATEGORY_LABELS: Record<NotificationCategory, string> = {
  IZIN: "Perizinan Santri",
  PENGUMUMAN: "Pengumuman Lembaga",
  SETORAN: "Setoran Hafalan",
  ABSENSI: "Kehadiran Halaqah",
  LAINNYA: "Aktivitas Lainnya",
};

export function classifyNotification(item: NotifikasiItem): NotificationCategory {
  if (item.category && CATEGORY_ORDER.includes(item.category)) {
    return item.category;
  }
  const rawDataCat = String(
    item.data?.category || item.data?.entity_type || ""
  ).toUpperCase();
  if (CATEGORY_ORDER.includes(rawDataCat as NotificationCategory)) {
    return rawDataCat as NotificationCategory;
  }
  const tplKey = String(item.template?.key || "").toUpperCase();
  const titleLower = String(item.judul || "").toLowerCase();
  if (tplKey.includes("IZIN") || titleLower.includes("izin")) return "IZIN";
  if (tplKey.includes("PENGUMUMAN") || titleLower.includes("pengumuman")) {
    return "PENGUMUMAN";
  }
  if (tplKey.includes("SETORAN") || titleLower.includes("setoran")) return "SETORAN";
  if (tplKey.includes("ABSENSI") || titleLower.includes("absensi")) return "ABSENSI";
  return "LAINNYA";
}

export function resolveNotificationTarget(
  item: NotifikasiItem,
  role?: string | null
): NotificationTargetRoute | null {
  const category = classifyNotification(item);
  const canManage =
    role === Role.SUPERADMIN || Boolean(role && isKepalaRole(role as Role));

  if (category === "IZIN") {
    if (canManage) {
      return {
        path: "/kepala-muhafidz/izin?status=PENDING",
        label: "Tinjau Izin",
      };
    }
    return {
      path: "/muhafidz/izin",
      label: "Lihat Izin",
    };
  }

  if (category === "PENGUMUMAN") {
    return {
      path: canManage ? "/kepala-muhafidz/pengumuman" : "/muhafidz/pengumuman",
      label: "Baca Pengumuman",
    };
  }

  return null;
}

export function groupNotificationsByCategory(
  items: NotifikasiItem[]
): GroupedNotifications[] {
  const buckets = new Map<NotificationCategory, NotifikasiItem[]>();
  for (const cat of CATEGORY_ORDER) {
    buckets.set(cat, []);
  }

  for (const item of items) {
    const cat = classifyNotification(item);
    buckets.get(cat)!.push(item);
  }

  return CATEGORY_ORDER.map((category) => {
    const list = buckets.get(category) || [];
    return {
      category,
      label: CATEGORY_LABELS[category],
      unreadCount: list.filter((n) => !n.is_read).length,
      items: list,
    };
  }).filter((g) => g.items.length > 0);
}

export function formatAudienceSummary(
  targets?: PengumumanTarget[] | null
): string {
  if (!targets || targets.length === 0) return "Semua (Staf & Wali Santri)";

  const labels = targets.map((t) => {
    if (t.target_label && t.target_label.trim()) return t.target_label;
    switch (t.target_type) {
      case "ALL":
        return "Semua (Staf & Wali Santri)";
      case "HALAQAH":
        return t.target_id ? `Halaqah #${t.target_id}` : "Per Halaqah";
      case "SANTRI":
        return t.target_id ? `Santri #${t.target_id}` : "Wali Santri";
      case "LEVEL":
        return "Level Tertentu";
      case "ROLE":
        return "Peran Tertentu";
      default:
        return t.target_type;
    }
  });

  return Array.from(new Set(labels)).join(", ");
}
