import { formatMoney } from '@/lib/money';
import { getDisplayStatus } from '@/lib/totals';
import type { InvoiceWithRelations, Locale } from '@/lib/types';

/**
 * Normalizes a phone number into digits suitable for `https://wa.me/<digits>`.
 *
 * Examples:
 * - `0812-3456-7890`     -> `6281234567890`
 * - `+62 812 3456 7890`  -> `6281234567890`
 * - `6281234567890`      -> `6281234567890`
 * - `+65 9123 4567`      -> `6591234567`
 * - `12345` or empty     -> `null`
 */
export function normalizeWhatsAppPhone(
  phone: string | null | undefined,
): string | null {
  if (!phone) return null;
  const trimmed = phone.trim();
  if (!trimmed) return null;

  const hasLeadingPlus = trimmed.startsWith('+');
  const digits = trimmed.replace(/\D/g, '');
  if (!digits) return null;

  let normalized: string;
  if (hasLeadingPlus) {
    normalized = digits;
  } else if (digits.startsWith('00')) {
    normalized = digits.slice(2);
  } else if (digits.startsWith('0')) {
    normalized = `62${digits.slice(1)}`;
  } else {
    normalized = digits;
  }

  if (normalized.length < 8) {
    return null;
  }

  return normalized;
}

function formatDueDate(isoDate: string, locale: Locale): string {
  const parts = isoDate.slice(0, 10).split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) {
    return isoDate;
  }
  const dt = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
  return new Intl.DateTimeFormat(locale === 'id' ? 'id-ID' : 'en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(dt);
}

/**
 * Builds a polite, editorial-tone WhatsApp message for an invoice in its
 * configured document locale (`id` or `en`).
 */
export function buildWhatsAppInvoiceMessage(
  invoice: InvoiceWithRelations,
  publicUrl: string,
  opts?: { isReminder?: boolean },
): string {
  const locale: Locale = invoice.locale === 'id' ? 'id' : 'en';
  const clientName =
    invoice.client.name ||
    invoice.client.company ||
    invoice.client_snapshot?.name ||
    (locale === 'id' ? 'Bapak/Ibu' : 'there');
  const businessName =
    invoice.business.name || invoice.business_snapshot?.name || 'Tagihin';
  const dueDateFormatted = formatDueDate(invoice.due_date, locale);
  const amountDueFormatted = formatMoney(
    invoice.amount_due,
    invoice.currency,
    locale,
  );
  const totalFormatted = formatMoney(invoice.total, invoice.currency, locale);

  const isPaid = invoice.status === 'paid';
  const isOverdue = getDisplayStatus(invoice) === 'overdue';
  const isReminder = Boolean(opts?.isReminder) || isOverdue;

  if (locale === 'id') {
    if (isPaid) {
      return [
        `Halo ${clientName},`,
        '',
        `Terima kasih, pembayaran untuk invoice ${invoice.number} dari ${businessName} sebesar ${totalFormatted} telah kami terima.`,
        '',
        `Lihat atau unduh salinan invoice di sini:`,
        publicUrl,
        '',
        `Terima kasih atas kerja samanya.`,
        `— ${businessName}`,
      ].join('\n');
    }

    if (isReminder) {
      return [
        `Halo ${clientName},`,
        '',
        `Sekadar pengingat ramah terkait invoice ${invoice.number} dari ${businessName} sebesar ${amountDueFormatted} yang jatuh tempo pada ${dueDateFormatted}.`,
        '',
        `Lihat rincian dan lakukan pembayaran melalui tautan berikut:`,
        publicUrl,
        '',
        `Jika pembayaran sudah dilakukan, silakan abaikan pesan ini. Terima kasih banyak.`,
        `— ${businessName}`,
      ].join('\n');
    }

    return [
      `Halo ${clientName},`,
      '',
      `Berikut invoice ${invoice.number} dari ${businessName} sebesar ${amountDueFormatted} dengan jatuh tempo ${dueDateFormatted}.`,
      '',
      `Lihat rincian dan lakukan pembayaran melalui tautan berikut:`,
      publicUrl,
      '',
      `Terima kasih atas kerja samanya.`,
      `— ${businessName}`,
    ].join('\n');
  }

  if (isPaid) {
    return [
      `Hi ${clientName},`,
      '',
      `Thank you — we have received your payment for invoice ${invoice.number} from ${businessName} (${totalFormatted}).`,
      '',
      `You can view or download your copy here:`,
      publicUrl,
      '',
      `Thank you for your business.`,
      `— ${businessName}`,
    ].join('\n');
  }

  if (isReminder) {
    return [
      `Hi ${clientName},`,
      '',
      `Just a gentle reminder regarding invoice ${invoice.number} from ${businessName} for ${amountDueFormatted}, due on ${dueDateFormatted}.`,
      '',
      `You can view the invoice and settle it directly here:`,
      publicUrl,
      '',
      `If payment has already been sent, please disregard this note. Thank you very much.`,
      `— ${businessName}`,
    ].join('\n');
  }

  return [
    `Hi ${clientName},`,
    '',
    `Here is invoice ${invoice.number} from ${businessName} for ${amountDueFormatted}, due on ${dueDateFormatted}.`,
    '',
    `You can view the details and pay online here:`,
    publicUrl,
    '',
    `Thank you for your business.`,
    `— ${businessName}`,
  ].join('\n');
}

/**
 * Builds a `https://wa.me/` share URL with pre-filled encoded message.
 * Falls back to `https://wa.me/?text=...` when the client has no valid phone
 * number so the sender can pick a recipient directly in WhatsApp.
 */
export function buildWhatsAppInvoiceUrl(
  invoice: InvoiceWithRelations,
  publicUrl: string,
  opts?: { isReminder?: boolean },
): string {
  const phone = normalizeWhatsAppPhone(
    invoice.client.phone ?? invoice.client_snapshot?.phone,
  );
  const message = buildWhatsAppInvoiceMessage(invoice, publicUrl, opts);
  const encodedText = encodeURIComponent(message);

  if (phone) {
    return `https://wa.me/${phone}?text=${encodedText}`;
  }
  return `https://wa.me/?text=${encodedText}`;
}
