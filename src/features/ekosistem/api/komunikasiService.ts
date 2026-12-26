import axiosClient from "@/lib/axiosClient";
import type { ApiResponse } from "@/lib/apiHelpers";

export interface PengumumanTargetItem {
  id_target?: number;
  target_type: "ALL" | "HALAQAH" | "LEVEL" | "SANTRI" | "ROLE" | "USER";
  target_id?: number | null;
}

export interface PengumumanItem {
  id_pengumuman: number;
  judul: string;
  isi: string;
  prioritas: "NORMAL" | "PENTING" | "URGENT";
  is_pinned: boolean;
  is_read?: boolean;
  tanggal_mulai?: string | null;
  tanggal_selesai?: string | null;
  created_at: string;
  targets?: PengumumanTargetItem[];
}

export interface NotifikasiItem {
  id_notifikasi: number;
  judul: string;
  pesan: string;
  channel: string;
  status: string;
  is_read: boolean;
  read_at?: string | null;
  created_at: string;
}

export interface IzinSantriItem {
  id_izin: number;
  id_santri: number;
  jenis: "SAKIT" | "IZIN" | "KELUARGA" | "LAINNYA";
  alasan: string;
  status: "PENDING" | "DISETUJUI" | "DITOLAK";
  catatan_approval?: string | null;
  tanggal_mulai: string;
  tanggal_selesai: string;
  santri?: { nama_santri: string; nomor_induk_santri?: string | null };
}

export interface EventParticipantItem {
  id_participant: number;
  id_event: number;
  id_santri: number;
  kategori_lomba?: string | null;
  status_hadir: string;
  nilai?: number | null;
  peringkat?: number | null;
}

export interface EventItem {
  id_event: number;
  judul_event: string;
  jenis_event: string;
  tanggal_mulai: string;
  tanggal_selesai?: string | null;
  lokasi?: string | null;
  kuota?: number | null;
  deskripsi?: string | null;
  status: string;
  participants?: EventParticipantItem[];
}

export interface DokumenItem {
  id_dokumen: number;
  id_santri?: number | null;
  judul_dokumen: string;
  kategori: string;
  storage_key: string;
  mime_type: string;
  ukuran_bytes: number;
  created_at: string;
}

export interface ApprovalItem {
  id_approval: number;
  entity_type: string;
  entity_id: number;
  action_type: string;
  requested_by: number;
  approved_by?: number | null;
  status: "PENDING" | "APPROVED" | "REJECTED";
  catatan?: string | null;
  created_at: string;
  resolved_at?: string | null;
}

export const komunikasiService = {
  // ── Pengumuman ───────────────────────────────────────────────────────────
  getPengumuman: async (): Promise<PengumumanItem[]> => {
    const res = await axiosClient.get<ApiResponse<PengumumanItem[]>>("/pengumuman");
    return res.data.data || [];
  },

  getUnreadPengumumanCount: async (): Promise<number> => {
    const res = await axiosClient.get<ApiResponse<{ unread_count: number }>>("/pengumuman/unread-count");
    return res.data.data?.unread_count ?? 0;
  },

  createPengumuman: async (payload: {
    judul: string;
    isi: string;
    prioritas?: "NORMAL" | "PENTING" | "URGENT";
    is_pinned?: boolean;
    targets?: PengumumanTargetItem[];
  }): Promise<PengumumanItem> => {
    const res = await axiosClient.post<ApiResponse<PengumumanItem>>("/pengumuman", payload);
    return res.data.data;
  },

  updatePengumuman: async (
    id: number,
    payload: {
      judul?: string;
      isi?: string;
      prioritas?: "NORMAL" | "PENTING" | "URGENT";
      is_pinned?: boolean;
      targets?: PengumumanTargetItem[];
    }
  ): Promise<PengumumanItem> => {
    const res = await axiosClient.put<ApiResponse<PengumumanItem>>(`/pengumuman/${id}`, payload);
    return res.data.data;
  },

  deletePengumuman: async (id: number): Promise<void> => {
    await axiosClient.delete(`/pengumuman/${id}`);
  },

  markPengumumanRead: async (id: number): Promise<void> => {
    await axiosClient.post(`/pengumuman/${id}/read`);
  },

  // ── Notifikasi ───────────────────────────────────────────────────────────
  getNotifikasi: async (): Promise<NotifikasiItem[]> => {
    const res = await axiosClient.get<ApiResponse<NotifikasiItem[]>>("/notifikasi");
    return res.data.data || [];
  },

  getUnreadNotifikasiCount: async (): Promise<number> => {
    const res = await axiosClient.get<ApiResponse<{ unread_count: number }>>("/notifikasi/unread-count");
    return res.data.data?.unread_count ?? 0;
  },

  markNotifikasiRead: async (id: number): Promise<void> => {
    await axiosClient.put(`/notifikasi/${id}/read`);
  },

  markAllNotifikasiRead: async (): Promise<void> => {
    await axiosClient.put("/notifikasi/read-all");
  },

  // ── Izin Santri ──────────────────────────────────────────────────────────
  getIzinList: async (status?: string): Promise<IzinSantriItem[]> => {
    const res = await axiosClient.get<ApiResponse<IzinSantriItem[]>>("/izin", {
      params: status && status !== "ALL" ? { status } : undefined,
    });
    return res.data.data || [];
  },

  ajukanIzin: async (payload: {
    id_santri: number;
    jenis: "SAKIT" | "IZIN" | "KELUARGA" | "LAINNYA";
    alasan: string;
    tanggal_mulai: string;
    tanggal_selesai: string;
  }): Promise<IzinSantriItem> => {
    const res = await axiosClient.post<ApiResponse<IzinSantriItem>>("/izin", payload);
    return res.data.data;
  },

  approveIzin: async (id: number, catatan_approval?: string): Promise<IzinSantriItem> => {
    const res = await axiosClient.put<ApiResponse<IzinSantriItem>>(`/izin/${id}/approve`, {
      catatan_approval,
    });
    return res.data.data;
  },

  rejectIzin: async (id: number, catatan_approval?: string): Promise<IzinSantriItem> => {
    const res = await axiosClient.put<ApiResponse<IzinSantriItem>>(`/izin/${id}/reject`, {
      catatan_approval,
    });
    return res.data.data;
  },

  // ── Events ───────────────────────────────────────────────────────────────
  getEvents: async (): Promise<EventItem[]> => {
    const res = await axiosClient.get<ApiResponse<EventItem[]>>("/events");
    return res.data.data || [];
  },

  createEvent: async (payload: {
    judul_event: string;
    jenis_event?: string;
    tanggal_mulai: string;
    tanggal_selesai?: string;
    lokasi?: string;
    kuota?: number;
    deskripsi?: string;
  }): Promise<EventItem> => {
    const res = await axiosClient.post<ApiResponse<EventItem>>("/events", payload);
    return res.data.data;
  },

  updateEvent: async (id: number, payload: Partial<EventItem>): Promise<EventItem> => {
    const res = await axiosClient.put<ApiResponse<EventItem>>(`/events/${id}`, payload);
    return res.data.data;
  },

  deleteEvent: async (id: number): Promise<void> => {
    await axiosClient.delete(`/events/${id}`);
  },

  registerParticipant: async (
    eventId: number,
    payload: { id_santri: number; kategori_lomba?: string }
  ): Promise<EventParticipantItem> => {
    const res = await axiosClient.post<ApiResponse<EventParticipantItem>>(
      `/events/${eventId}/participants`,
      payload
    );
    return res.data.data;
  },

  updateParticipant: async (
    eventId: number,
    santriId: number,
    payload: { status_hadir?: string; nilai?: number; peringkat?: number }
  ): Promise<EventParticipantItem> => {
    const res = await axiosClient.patch<ApiResponse<EventParticipantItem>>(
      `/events/${eventId}/participants/${santriId}`,
      payload
    );
    return res.data.data;
  },

  removeParticipant: async (eventId: number, santriId: number): Promise<void> => {
    await axiosClient.delete(`/events/${eventId}/participants/${santriId}`);
  },

  // ── Dokumen Arsip ────────────────────────────────────────────────────────
  getDokumen: async (): Promise<DokumenItem[]> => {
    const res = await axiosClient.get<ApiResponse<DokumenItem[]>>("/dokumen");
    return res.data.data || [];
  },

  presignDokumen: async (payload: {
    judul_dokumen: string;
    file_name: string;
    content_type?: string;
    kategori?: string;
  }): Promise<{ storageKey: string; url: string; uploadUrl?: string }> => {
    const res = await axiosClient.post<
      ApiResponse<{ storageKey: string; url: string; uploadUrl?: string }>
    >("/dokumen/presign", payload);
    return res.data.data;
  },

  getDokumenDownloadUrl: async (
    id: number
  ): Promise<{ url: string; storageKey: string; expiresInSeconds: number }> => {
    const res = await axiosClient.get<
      ApiResponse<{ url: string; storageKey: string; expiresInSeconds: number }>
    >(`/dokumen/${id}/download`);
    return res.data.data;
  },

  saveDokumen: async (payload: {
    judul_dokumen: string;
    kategori: string;
    storage_key: string;
    mime_type?: string;
    ukuran_bytes?: number;
    id_santri?: number;
  }): Promise<DokumenItem> => {
    const res = await axiosClient.post<ApiResponse<DokumenItem>>("/dokumen", payload);
    return res.data.data;
  },

  deleteDokumen: async (id: number): Promise<void> => {
    await axiosClient.delete(`/dokumen/${id}`);
  },

  // ── Approvals ────────────────────────────────────────────────────────────
  getApprovals: async (status?: string): Promise<ApprovalItem[]> => {
    const res = await axiosClient.get<ApiResponse<ApprovalItem[]>>("/approvals", {
      params: status && status !== "ALL" ? { status } : undefined,
    });
    return res.data.data || [];
  },

  createApproval: async (payload: {
    entity_type: string;
    entity_id: number;
    action_type: string;
    catatan?: string;
  }): Promise<ApprovalItem> => {
    const res = await axiosClient.post<ApiResponse<ApprovalItem>>("/approvals", payload);
    return res.data.data;
  },

  decideApproval: async (
    id: number,
    payload: { status: "APPROVED" | "REJECTED"; catatan?: string }
  ): Promise<ApprovalItem> => {
    const res = await axiosClient.patch<ApiResponse<ApprovalItem>>(`/approvals/${id}/decision`, payload);
    return res.data.data;
  },
};
