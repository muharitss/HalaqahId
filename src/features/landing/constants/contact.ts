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
