const rawPhone = import.meta.env?.VITE_CONTACT_PHONE || "+62 831-3221-2944";
const sanitizedDigits = rawPhone.replace(/[^\d]/g, "");
const waDigits = sanitizedDigits.startsWith("0")
  ? `62${sanitizedDigits.slice(1)}`
  : sanitizedDigits;

export const CONTACT_INFO = {
  email: import.meta.env?.VITE_CONTACT_EMAIL || "muharitss@outlook.com",
  phoneDisplay: rawPhone,
  phoneHref: `tel:+${waDigits}`,
  whatsappUrl: `https://wa.me/${waDigits}`,
  address:
    import.meta.env?.VITE_CONTACT_ADDRESS ||
    "Dusun Kalangan, RT 01/RW 00, Gegunung, Tirtohargo, Kec. Kretek, Bantul, Daerah Istimewa Yogyakarta 55772",
} as const;

export const CONTACT_TOPICS = [
  "Permintaan Demo",
  "Informasi Paket",
  "Migrasi Data",
  "Dukungan Teknis",
] as const;

export type ContactTopic = (typeof CONTACT_TOPICS)[number];

export interface ContactMessageMetadata {
  topic?: string;
  institution?: string;
  whatsapp?: string;
  message: string;
}

/**
 * Formats optional topic, institution, and WhatsApp details into the message
 * body accepted by the backend `/landing/contact` endpoint (max 2000 chars).
 */
export function formatContactPayloadMessage({
  topic,
  institution,
  whatsapp,
  message,
}: ContactMessageMetadata): string {
  const headerLines: string[] = [];
  const trimmedTopic = topic?.trim();
  const trimmedInstitution = institution?.trim();
  const trimmedWhatsapp = whatsapp?.trim();
  const trimmedMessage = message.trim();

  if (trimmedTopic) headerLines.push(`Topik: ${trimmedTopic}`);
  if (trimmedInstitution) headerLines.push(`Lembaga: ${trimmedInstitution}`);
  if (trimmedWhatsapp) headerLines.push(`WhatsApp: ${trimmedWhatsapp}`);

  if (headerLines.length === 0) {
    return trimmedMessage.slice(0, 2000);
  }

  return `${headerLines.join("\n")}\n\n${trimmedMessage}`.slice(0, 2000);
}
