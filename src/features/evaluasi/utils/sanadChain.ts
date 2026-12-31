import type { SanadItem } from "../api/evaluasiService";

export type SanadNodeRole = "SUMBER" | "PERIWAYAT" | "GURU" | "SANTRI";

export interface SanadNode {
  generasi: number;
  nama: string;
  role: SanadNodeRole;
}

export type VisibleSanadRow =
  | { kind: "node"; node: SanadNode; isMatch: boolean }
  | { kind: "collapsed"; count: number; startGen: number; endGen: number };

export function parseSanadChain(raw: string, guruName?: string | null): SanadNode[] {
  const parts = (raw || "")
    .split(/\n|->|→|»/g)
    .map((s) => s.trim())
    .filter(Boolean);

  if (parts.length === 0) return [];
  const normalizedGuru = guruName?.trim().toLowerCase() || "";

  return parts.map((nama, idx) => {
    let role: SanadNodeRole = "PERIWAYAT";
    if (idx === 0) {
      role = "SUMBER";
    } else if (idx === parts.length - 1 && parts.length > 1) {
      role = "SANTRI";
    } else if (
      normalizedGuru &&
      nama.toLowerCase().includes(normalizedGuru)
    ) {
      role = "GURU";
    } else if (parts.length >= 3 && idx === parts.length - 2) {
      role = "GURU";
    }
    return {
      generasi: idx + 1,
      nama,
      role,
    };
  });
}

export function buildVisibleSanadRows(
  nodes: SanadNode[],
  options: { expanded: boolean; search?: string; collapseThreshold?: number }
): VisibleSanadRow[] {
  const { expanded, search = "", collapseThreshold = 8 } = options;
  const qLower = search.trim().toLowerCase();

  const matches = nodes.map((node) =>
    Boolean(qLower) && node.nama.toLowerCase().includes(qLower)
  );

  if (expanded || nodes.length <= collapseThreshold) {
    return nodes.map((node, idx) => ({
      kind: "node",
      node,
      isMatch: matches[idx],
    }));
  }

  const keep = new Set<number>();
  for (let i = 0; i < Math.min(3, nodes.length); i++) keep.add(i);
  for (let i = Math.max(0, nodes.length - 2); i < nodes.length; i++) keep.add(i);
  matches.forEach((isMatch, idx) => {
    if (isMatch) keep.add(idx);
  });

  const rows: VisibleSanadRow[] = [];
  let i = 0;
  while (i < nodes.length) {
    if (keep.has(i)) {
      rows.push({ kind: "node", node: nodes[i], isMatch: matches[i] });
      i++;
      continue;
    }

    const start = i;
    while (i < nodes.length && !keep.has(i)) i++;
    const hiddenCount = i - start;

    if (hiddenCount === 1) {
      rows.push({
        kind: "node",
        node: nodes[start],
        isMatch: matches[start],
      });
    } else {
      rows.push({
        kind: "collapsed",
        count: hiddenCount,
        startGen: nodes[start].generasi,
        endGen: nodes[i - 1].generasi,
      });
    }
  }

  return rows;
}

export function filterSanadItems(
  items: SanadItem[],
  filters: { search?: string; qiraat?: string }
): SanadItem[] {
  const q = (filters.search || "").trim().toLowerCase();
  const qiraat = (filters.qiraat || "ALL").trim();

  return items.filter((item) => {
    if (qiraat !== "ALL" && (item.qiraat || "") !== qiraat) {
      return false;
    }
    if (!q) return true;
    const haystack = [
      item.nama_sanad,
      item.qiraat || "",
      item.jalur_riwayat || "",
      item.rantai_sanad,
      item.keterangan || "",
      item.guru?.name || "",
    ]
      .join(" ")
      .toLowerCase();
    return haystack.includes(q);
  });
}
