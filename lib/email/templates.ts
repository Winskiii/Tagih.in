import type { EmailType, Locale } from '../types';

export interface InvoiceEmailData {
  businessName: string;
  clientName: string;
  invoiceNumber: string;
  amountDueFormatted: string;
  totalFormatted: string;
  amountPaidFormatted?: string;
  issueDate: string;
  dueDate: string;
  publicUrl: string;
  dashboardUrl?: string;
  customMessage?: string | null;
  paymentMethod?: string | null;
  paidAt?: string | null;
  locale: Locale;
}

export interface RenderedEmail {
  subject: string;
  html: string;
  text: string;
}

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderSteepEmailLayout(params: {
  eyebrow: string;
  heading: string;
  greeting: string;
  bodyLines: string[];
  calloutLabel: string;
  calloutValue: string;
  calloutSubtext?: string;
  ctaLabel: string;
  ctaUrl: string;
  footerNote: string;
  businessName: string;
}): string {
  const bodyHtml = params.bodyLines
    .map(
      (line) =>
        `<p style="margin:0 0 14px 0;font-size:15px;line-height:1.55;color:#17191c;">${escapeHtml(line)}</p>`,
    )
    .join('');

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
</head>
<body style="margin:0;padding:0;background-color:#fafafb;font-family:-apple-system,BlinkMacSystemFont,'Inter','Segoe UI',Helvetica,Arial,sans-serif;color:#17191c;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#fafafb;padding:36px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background-color:#ffffff;border:1px solid #ececec;border-radius:20px;overflow:hidden;">
          <tr>
            <td style="padding:36px 36px 28px 36px;">
              <p style="margin:0 0 12px 0;font-size:13px;color:#979799;letter-spacing:0.02em;">${escapeHtml(params.eyebrow)}</p>
              <h1 style="margin:0 0 24px 0;font-family:Georgia,'Times New Roman',serif;font-weight:400;font-size:30px;line-height:1.25;letter-spacing:-0.02em;color:#17191c;">${escapeHtml(params.heading)}</h1>

              <p style="margin:0 0 14px 0;font-size:15px;line-height:1.55;color:#17191c;">${escapeHtml(params.greeting)}</p>
              ${bodyHtml}

              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:24px 0;background-color:#fbe1d1;border-radius:16px;">
                <tr>
                  <td style="padding:20px 24px;">
                    <p style="margin:0 0 4px 0;font-size:13px;color:#5d2a1a;">${escapeHtml(params.calloutLabel)}</p>
                    <p style="margin:0;font-size:24px;font-weight:500;color:#5d2a1a;font-variant-numeric:tabular-nums;">${escapeHtml(params.calloutValue)}</p>
                    ${
                      params.calloutSubtext
                        ? `<p style="margin:6px 0 0 0;font-size:13px;color:#5d2a1a;">${escapeHtml(params.calloutSubtext)}</p>`
                        : ''
                    }
                  </td>
                </tr>
              </table>

              <table role="presentation" cellspacing="0" cellpadding="0" style="margin:24px 0 8px 0;">
                <tr>
                  <td>
                    <a href="${escapeHtml(params.ctaUrl)}" style="display:inline-block;background-color:#17191c;color:#ffffff;text-decoration:none;font-size:15px;line-height:1;padding:14px 24px;border-radius:9999px;">${escapeHtml(params.ctaLabel)}</a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:20px 36px 28px 36px;border-top:1px solid #ececec;">
              <p style="margin:0 0 6px 0;font-size:13px;line-height:1.5;color:#777b86;">${escapeHtml(params.footerNote)}</p>
              <p style="margin:0;font-size:12px;color:#979799;">${escapeHtml(params.businessName)} &middot; Sent via Tagihin</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export function renderInvoiceSentEmail(data: InvoiceEmailData): RenderedEmail {
  const isId = data.locale === 'id';

  const subject = isId
    ? `Invoice ${data.invoiceNumber} dari ${data.businessName}`
    : `Invoice ${data.invoiceNumber} from ${data.businessName}`;

  const greeting = isId
    ? `Halo ${data.clientName},`
    : `Hello ${data.clientName},`;

  const bodyLines = isId
    ? [
        `${data.businessName} telah mengirimkan invoice ${data.invoiceNumber} kepada Anda.`,
        ...(data.customMessage ? [data.customMessage] : []),
        `Tanggal jatuh tempo: ${data.dueDate}. Anda dapat melihat rincian invoice dan menyelesaikan pembayaran secara online melalui tautan di bawah ini.`,
      ]
    : [
        `${data.businessName} has sent you invoice ${data.invoiceNumber}.`,
        ...(data.customMessage ? [data.customMessage] : []),
        `Due date: ${data.dueDate}. You can view the full invoice and pay online using the link below.`,
      ];

  const calloutLabel = isId ? 'Total tagihan' : 'Amount due';
  const calloutSubtext = isId
    ? `Jatuh tempo ${data.dueDate}`
    : `Due ${data.dueDate}`;
  const ctaLabel = isId ? 'Lihat & bayar invoice' : 'View & pay invoice';
  const footerNote = isId
    ? 'Jika ada pertanyaan mengenai invoice ini, silakan balas email ini secara langsung.'
    : 'If you have any questions about this invoice, simply reply to this email.';

  const html = renderSteepEmailLayout({
    eyebrow: `${data.businessName} · ${data.invoiceNumber}`,
    heading: isId
      ? `Invoice ${data.invoiceNumber}`
      : `Invoice ${data.invoiceNumber}`,
    greeting,
    bodyLines,
    calloutLabel,
    calloutValue: data.amountDueFormatted,
    calloutSubtext,
    ctaLabel,
    ctaUrl: data.publicUrl,
    footerNote,
    businessName: data.businessName,
  });

  const text = [
    greeting,
    '',
    ...bodyLines,
    '',
    `${calloutLabel}: ${data.amountDueFormatted} (${calloutSubtext})`,
    `${ctaLabel}: ${data.publicUrl}`,
    '',
    footerNote,
    `${data.businessName} — Tagihin`,
  ].join('\n');

  return { subject, html, text };
}

export function renderInvoiceReminderEmail(
  data: InvoiceEmailData,
): RenderedEmail {
  const isId = data.locale === 'id';

  const subject = isId
    ? `Pengingat: Invoice ${data.invoiceNumber} dari ${data.businessName}`
    : `Reminder: Invoice ${data.invoiceNumber} from ${data.businessName}`;

  const greeting = isId
    ? `Halo ${data.clientName},`
    : `Hello ${data.clientName},`;

  const bodyLines = isId
    ? [
        `Pengingat ramah bahwa invoice ${data.invoiceNumber} jatuh tempo pada ${data.dueDate}.`,
        ...(data.customMessage ? [data.customMessage] : []),
        'Jika pembayaran sudah dilakukan, silakan abaikan pesan ini. Anda dapat melihat dan membayar invoice melalui tautan di bawah ini.',
      ]
    : [
        `A friendly reminder that invoice ${data.invoiceNumber} was due on ${data.dueDate}.`,
        ...(data.customMessage ? [data.customMessage] : []),
        'If you have already sent payment, please disregard this note. Otherwise, you can view and pay the invoice below.',
      ];

  const calloutLabel = isId ? 'Sisa tagihan' : 'Amount due';
  const calloutSubtext = isId
    ? `Jatuh tempo ${data.dueDate}`
    : `Due ${data.dueDate}`;
  const ctaLabel = isId ? 'Lihat & bayar invoice' : 'View & pay invoice';
  const footerNote = isId
    ? 'Balas email ini jika Anda memerlukan penyesuaian atau bantuan terkait pembayaran.'
    : 'Reply to this email if you need any assistance with this invoice.';

  const html = renderSteepEmailLayout({
    eyebrow: `${data.businessName} · ${data.invoiceNumber}`,
    heading: isId ? 'Pengingat pembayaran' : 'Payment reminder',
    greeting,
    bodyLines,
    calloutLabel,
    calloutValue: data.amountDueFormatted,
    calloutSubtext,
    ctaLabel,
    ctaUrl: data.publicUrl,
    footerNote,
    businessName: data.businessName,
  });

  const text = [
    greeting,
    '',
    ...bodyLines,
    '',
    `${calloutLabel}: ${data.amountDueFormatted} (${calloutSubtext})`,
    `${ctaLabel}: ${data.publicUrl}`,
    '',
    footerNote,
    `${data.businessName} — Tagihin`,
  ].join('\n');

  return { subject, html, text };
}

export function renderInvoicePaidOwnerEmail(
  data: InvoiceEmailData,
): RenderedEmail {
  const isId = data.locale === 'id';
  const paidAmount = data.amountPaidFormatted || data.totalFormatted;

  const subject = isId
    ? `Pembayaran diterima: Invoice ${data.invoiceNumber} (${paidAmount})`
    : `Payment received: Invoice ${data.invoiceNumber} (${paidAmount})`;

  const greeting = isId
    ? `Halo tim ${data.businessName},`
    : `Hello ${data.businessName},`;

  const methodLine = data.paymentMethod
    ? isId
      ? `Metode pembayaran: ${data.paymentMethod}.`
      : `Payment method: ${data.paymentMethod}.`
    : null;

  const bodyLines = isId
    ? [
        `Pembayaran untuk invoice ${data.invoiceNumber} dari ${data.clientName} telah diterima.`,
        ...(methodLine ? [methodLine] : []),
        'Status invoice dan ringkasan dasbor Anda telah diperbarui secara otomatis.',
      ]
    : [
        `Payment for invoice ${data.invoiceNumber} from ${data.clientName} has been received.`,
        ...(methodLine ? [methodLine] : []),
        'Your invoice status and dashboard summary have been updated automatically.',
      ];

  const ctaUrl = data.dashboardUrl || data.publicUrl;
  const ctaLabel = isId ? 'Lihat detail invoice' : 'View invoice details';
  const calloutLabel = isId ? 'Jumlah diterima' : 'Amount received';
  const calloutSubtext = isId
    ? `Lunas · ${data.clientName}`
    : `Paid in full · ${data.clientName}`;
  const footerNote = isId
    ? 'Notifikasi otomatis dari akun Tagihin Anda.'
    : 'Automatic notification from your Tagihin workspace.';

  const html = renderSteepEmailLayout({
    eyebrow: `Tagihin · ${data.invoiceNumber}`,
    heading: isId ? 'Pembayaran diterima.' : 'Payment received.',
    greeting,
    bodyLines,
    calloutLabel,
    calloutValue: paidAmount,
    calloutSubtext,
    ctaLabel,
    ctaUrl,
    footerNote,
    businessName: data.businessName,
  });

  const text = [
    greeting,
    '',
    ...bodyLines,
    '',
    `${calloutLabel}: ${paidAmount}`,
    `${ctaLabel}: ${ctaUrl}`,
    '',
    footerNote,
  ].join('\n');

  return { subject, html, text };
}

export function renderPaymentReceiptEmail(
  data: InvoiceEmailData,
): RenderedEmail {
  const isId = data.locale === 'id';
  const paidAmount = data.amountPaidFormatted || data.totalFormatted;

  const subject = isId
    ? `Tanda terima pembayaran — Invoice ${data.invoiceNumber}`
    : `Payment receipt — Invoice ${data.invoiceNumber}`;

  const greeting = isId
    ? `Halo ${data.clientName},`
    : `Hello ${data.clientName},`;

  const bodyLines = isId
    ? [
        `Lunas. Terima kasih atas pembayaran Anda untuk invoice ${data.invoiceNumber} kepada ${data.businessName}.`,
        ...(data.paymentMethod
          ? [`Metode pembayaran: ${data.paymentMethod}.`]
          : []),
        'Anda dapat mengunduh salinan invoice yang telah lunas kapan saja melalui tautan di bawah ini.',
      ]
    : [
        `Paid in full. Thank you for your payment on invoice ${data.invoiceNumber} to ${data.businessName}.`,
        ...(data.paymentMethod
          ? [`Payment method: ${data.paymentMethod}.`]
          : []),
        'You can view or download your paid invoice copy anytime using the link below.',
      ];

  const calloutLabel = isId ? 'Jumlah dibayar' : 'Amount paid';
  const calloutSubtext = data.paidAt
    ? isId
      ? `Diterima pada ${data.paidAt}`
      : `Received on ${data.paidAt}`
    : isId
      ? 'Lunas. Terima kasih.'
      : 'Paid in full. Thank you.';
  const ctaLabel = isId ? 'Lihat tanda terima' : 'View receipt';
  const footerNote = isId
    ? 'Simpan email ini sebagai bukti pembayaran Anda.'
    : 'Keep this email for your payment records.';

  const html = renderSteepEmailLayout({
    eyebrow: `${data.businessName} · ${data.invoiceNumber}`,
    heading: isId ? 'Lunas. Terima kasih.' : 'Paid in full. Thank you.',
    greeting,
    bodyLines,
    calloutLabel,
    calloutValue: paidAmount,
    calloutSubtext,
    ctaLabel,
    ctaUrl: data.publicUrl,
    footerNote,
    businessName: data.businessName,
  });

  const text = [
    greeting,
    '',
    ...bodyLines,
    '',
    `${calloutLabel}: ${paidAmount}`,
    `${ctaLabel}: ${data.publicUrl}`,
    '',
    footerNote,
    `${data.businessName} — Tagihin`,
  ].join('\n');

  return { subject, html, text };
}

export function renderTagihinEmail(
  type: EmailType,
  data: InvoiceEmailData,
): RenderedEmail {
  switch (type) {
    case 'invoice_sent':
      return renderInvoiceSentEmail(data);
    case 'invoice_reminder':
      return renderInvoiceReminderEmail(data);
    case 'invoice_paid_owner':
      return renderInvoicePaidOwnerEmail(data);
    case 'payment_receipt':
      return renderPaymentReceiptEmail(data);
  }
}
