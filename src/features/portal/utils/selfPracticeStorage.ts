import type { SelfPracticeSession } from "../types";

const STORAGE_PREFIX = "halaqah_portal_practice:";
const MAX_SESSIONS = 50;

const getStorage = (): Storage | null => {
  if (typeof globalThis === "undefined") return null;
  try {
    const candidate = (globalThis as { localStorage?: Storage }).localStorage;
    return candidate ?? null;
  } catch {
    return null;
  }
};

export const getPracticeStorageKey = (scopeKey: string): string => {
  const safeScope = (scopeKey || "default").trim().toLowerCase();
  return `${STORAGE_PREFIX}${safeScope}`;
};

const toLocalDateKey = (date: Date): string => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
};

export const loadPracticeSessions = (scopeKey: string): SelfPracticeSession[] => {
  const storage = getStorage();
  if (!storage || !scopeKey) return [];
  try {
    const raw = storage.getItem(getPracticeStorageKey(scopeKey));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is SelfPracticeSession =>
          item &&
          typeof item === "object" &&
          typeof item.id === "string" &&
          typeof item.page === "number" &&
          typeof item.rating === "string" &&
          typeof item.completed_at === "string"
      )
      .slice(0, MAX_SESSIONS);
  } catch {
    return [];
  }
};

export const recordPracticeSession = (
  scopeKey: string,
  session: Omit<SelfPracticeSession, "id" | "completed_at">,
  now: Date = new Date()
): SelfPracticeSession[] => {
  const existing = loadPracticeSessions(scopeKey);
  const nextItem: SelfPracticeSession = {
    ...session,
    id: `${now.getTime()}-${Math.random().toString(36).slice(2, 8)}`,
    completed_at: now.toISOString(),
  };
  const updated = [nextItem, ...existing].slice(0, MAX_SESSIONS);

  const storage = getStorage();
  if (storage && scopeKey) {
    try {
      storage.setItem(getPracticeStorageKey(scopeKey), JSON.stringify(updated));
    } catch {
      // Non-blocking if storage quota is full or blocked
    }
  }
  return updated;
};

export const getPracticedSurahIdsToday = (
  sessions: SelfPracticeSession[],
  now: Date = new Date()
): Set<number> => {
  const todayKey = toLocalDateKey(now);
  const result = new Set<number>();
  for (const s of sessions) {
    if (!s.surah_id) continue;
    const d = new Date(s.completed_at);
    if (!Number.isNaN(d.getTime()) && toLocalDateKey(d) === todayKey) {
      result.add(s.surah_id);
    }
  }
  return result;
};

export const getTodayPracticeStats = (
  sessions: SelfPracticeSession[],
  now: Date = new Date()
): {
  totalSessions: number;
  lancarCount: number;
  raguCount: number;
  ulangCount: number;
} => {
  const todayKey = toLocalDateKey(now);
  let totalSessions = 0;
  let lancarCount = 0;
  let raguCount = 0;
  let ulangCount = 0;

  for (const s of sessions) {
    const d = new Date(s.completed_at);
    if (Number.isNaN(d.getTime()) || toLocalDateKey(d) !== todayKey) continue;
    totalSessions += 1;
    if (s.rating === "LANCAR") lancarCount += 1;
    else if (s.rating === "RAGU") raguCount += 1;
    else if (s.rating === "ULANG") ulangCount += 1;
  }

  return { totalSessions, lancarCount, raguCount, ulangCount };
};
