import crypto from 'node:crypto';
import type { CurrencyCode, PaymentMethod } from '../types';
import type {
  CreatePaymentLinkInput,
  CreatePaymentLinkResult,
  NormalizedPaymentEvent,
  PaymentProvider,
} from './provider';

const XENDIT_INVOICES_URL = 'https://api.xendit.co/v2/invoices';

/**
 * Constant-time verification for Xendit's `x-callback-token` webhook header.
 * Hashing both inputs before `timingSafeEqual` avoids leaking token length.
 */
export function verifyXenditCallbackToken(
  headerToken: string | null | undefined,
  expectedToken: string | null | undefined,
): boolean {
  if (!headerToken || !expectedToken) {
    return false;
  }

  const headerDigest = crypto
    .createHash('sha256')
    .update(headerToken, 'utf8')
    .digest();
  const expectedDigest = crypto
    .createHash('sha256')
    .update(expectedToken, 'utf8')
    .digest();

  return crypto.timingSafeEqual(headerDigest, expectedDigest);
}

export function mapXenditPaymentMethod(
  paymentMethod?: string | null,
  paymentChannel?: string | null,
): PaymentMethod {
  const combined = `${paymentMethod ?? ''} ${paymentChannel ?? ''}`.toUpperCase();

  if (combined.includes('QRIS') || combined.includes('QR_CODE')) {
    return 'qris';
  }
  if (
    combined.includes('BANK_TRANSFER') ||
    combined.includes('VIRTUAL_ACCOUNT') ||
    /\b(BCA|BNI|BRI|MANDIRI|PERMATA|BSI|CIMB|SAHABAT_SAMPOERNA)\b/.test(
      combined,
    )
  ) {
    return 'virtual_account';
  }
  if (
    combined.includes('EWALLET') ||
    /\b(OVO|DANA|SHOPEEPAY|LINKAJA|ASTRAPAY|GOPAY)\b/.test(combined)
  ) {
    return 'ewallet';
  }
  if (combined.includes('CREDIT_CARD') || combined.includes('CARD')) {
    return 'card';
  }

  return 'other';
}

function asCurrencyCode(value: unknown): CurrencyCode {
  const upper = String(value ?? 'IDR').toUpperCase();
  if (
    upper === 'IDR' ||
    upper === 'USD' ||
    upper === 'SGD' ||
    upper === 'EUR' ||
    upper === 'AUD'
  ) {
    return upper;
  }
  return 'IDR';
}

export function parseXenditWebhookPayload(
  payload: Record<string, unknown>,
): NormalizedPaymentEvent | null {
  const externalId =
    typeof payload.external_id === 'string' ? payload.external_id : '';
  const status =
    typeof payload.status === 'string' ? payload.status.toUpperCase() : '';

  if (!externalId || !status) {
    return null;
  }

  const providerRef = typeof payload.id === 'string' ? payload.id : null;
  const eventId =
    typeof payload.payment_id === 'string' && payload.payment_id
      ? `${payload.payment_id}:${status}`
      : `${providerRef ?? externalId}:${status}`;

  let eventType: NormalizedPaymentEvent['eventType'] = 'ignored';
  if (status === 'PAID' || status === 'SETTLED') {
    eventType = 'paid';
  } else if (status === 'EXPIRED') {
    eventType = 'expired';
  } else if (status === 'FAILED') {
    eventType = 'failed';
  }

  const rawAmount =
    typeof payload.paid_amount === 'number'
      ? payload.paid_amount
      : typeof payload.amount === 'number'
        ? payload.amount
        : Number(payload.paid_amount ?? payload.amount ?? 0);

  const amount = Number.isFinite(rawAmount) ? Math.round(rawAmount) : 0;
  const currency = asCurrencyCode(payload.currency);

  const method = mapXenditPaymentMethod(
    typeof payload.payment_method === 'string' ? payload.payment_method : null,
    typeof payload.payment_channel === 'string'
      ? payload.payment_channel
      : null,
  );

  const paidAtStr =
    typeof payload.paid_at === 'string'
      ? payload.paid_at
      : typeof payload.updated === 'string'
        ? payload.updated
        : null;
  const parsedPaidAt = paidAtStr ? new Date(paidAtStr) : new Date();
  const paidAt = Number.isNaN(parsedPaidAt.getTime())
    ? new Date()
    : parsedPaidAt;

  const reference =
    typeof payload.payment_id === 'string'
      ? payload.payment_id
      : providerRef;

  return {
    provider: 'xendit',
    eventId,
    eventType,
    rawEventType: status,
    externalId,
    providerRef,
    amount,
    currency,
    method,
    reference,
    paidAt,
    payload,
  };
}

interface XenditCreateInvoiceResponse {
  id: string;
  external_id: string;
  invoice_url: string;
  expiry_date?: string;
}

export function createXenditProvider(): PaymentProvider {
  return {
    name: 'xendit',

    get isLive(): boolean {
      return Boolean(process.env.XENDIT_SECRET_KEY?.trim());
    },

    async createPaymentLink(
      input: CreatePaymentLinkInput,
    ): Promise<CreatePaymentLinkResult> {
      const secretKey = process.env.XENDIT_SECRET_KEY?.trim();
      if (!secretKey) {
        throw new Error(
          'XENDIT_SECRET_KEY is not configured. Check provider.isLive before creating a live Xendit invoice.',
        );
      }

      const durationSeconds = input.durationSeconds ?? 86400;
      const authHeader = `Basic ${Buffer.from(`${secretKey}:`).toString('base64')}`;

      const body: Record<string, unknown> = {
        external_id: input.externalId,
        amount: input.amount,
        currency: input.currency,
        description: input.description,
        success_redirect_url: input.successUrl,
        failure_redirect_url: input.failureUrl,
        invoice_duration: durationSeconds,
      };

      if (input.payerEmail) {
        body.payer_email = input.payerEmail;
      }

      const response = await fetch(XENDIT_INVOICES_URL, {
        method: 'POST',
        headers: {
          Authorization: authHeader,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
      });

      if (!response.ok) {
        const errorText = await response.text().catch(() => '');
        throw new Error(
          `Xendit invoice creation failed (${response.status}): ${errorText}`,
        );
      }

      const data = (await response.json()) as XenditCreateInvoiceResponse;
      const expiresAt = data.expiry_date
        ? new Date(data.expiry_date)
        : new Date(Date.now() + durationSeconds * 1000);

      return {
        provider: 'xendit',
        externalId: data.external_id || input.externalId,
        providerRef: data.id,
        url: data.invoice_url,
        expiresAt,
      };
    },

    async verifyWebhook(req: Request): Promise<NormalizedPaymentEvent | null> {
      const expectedToken = process.env.XENDIT_WEBHOOK_TOKEN?.trim();
      const headerToken = req.headers.get('x-callback-token');

      if (!verifyXenditCallbackToken(headerToken, expectedToken)) {
        return null;
      }

      let payload: unknown;
      try {
        payload = await req.json();
      } catch {
        return null;
      }

      if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
        return null;
      }

      return parseXenditWebhookPayload(payload as Record<string, unknown>);
    },
  };
}

export const xenditProvider: PaymentProvider = createXenditProvider();
