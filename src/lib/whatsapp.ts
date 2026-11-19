/**
 * Normalise a Pakistani mobile number to WhatsApp's international form (digits only).
 * Accepts "0300 1234567", "+92 300 1234567", "923001234567", "(0300) 123-4567".
 * Returns null when it does not look like a Pakistani mobile number.
 */
export function normalizePkPhone(input: string): string | null {
  const digits = input.replace(/[^\d+]/g, "").replace(/^\+/, "");
  let national: string;
  if (digits.startsWith("0092")) national = digits.slice(4);
  else if (digits.startsWith("92")) national = digits.slice(2);
  else if (digits.startsWith("0")) national = digits.slice(1);
  else national = digits;
  // Mobile numbers: 3XX XXXXXXX (10 digits after the country code).
  return /^3\d{9}$/.test(national) ? `92${national}` : null;
}

/** A wa.me deep link that opens WhatsApp with a prefilled message. Free, no Business API needed. */
export function whatsappLink(message: string, phone?: string | null): string {
  const normalized = phone ? normalizePkPhone(phone) : null;
  const base = normalized ? `https://wa.me/${normalized}` : "https://wa.me/";
  return `${base}?text=${encodeURIComponent(message)}`;
}

export function inviteMessage(opts: { guestName: string; eventName: string; link: string }): string {
  return `Assalam o Alaikum ${opts.guestName}! Aap ko "${opts.eventName}" mein invite kiya gaya hai. ` +
    `Yahan se join karein, RSVP karein aur photos share karein: ${opts.link}`;
}
