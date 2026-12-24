import crypto from 'node:crypto';
import type {
  CurrencyCode,
  PaymentMethod,
  PaymentProviderName,
} from '../types';
import { xenditProvider } from './xendit';
import { stripeProvider } from './stripe';

export interface CreatePaymentLinkInput {
  invoiceId: string;
  invoiceNumber?: string;
  externalId: string;
  amount: number; // integer minor units
  currency: CurrencyCode;
  payerEmail?: string | null;
  payerName?: string | null;
  description: string;
  successUrl: string;
  failureUrl: string;
  durationSeconds?: number; // default 86400 (24h)
}

export interface CreatePaymentLinkResult {
  provider: PaymentProviderName;
  externalId: string;
  providerRef: string;
  url: string;
  expiresAt: Date;
}

export interface NormalizedPaymentEvent {
  provider: PaymentProviderName;
  eventId: string;
  eventType: 'paid' | 'expired' | 'failed' | 'ignored';
  rawEventType: string;
  externalId: string;
  providerRef: string | null;
  invoiceId?: string | null;
  amount: number; // integer minor units
  currency: CurrencyCode;
  method: PaymentMethod;
  reference: string | null;
  paidAt: Date;
  payload: Record<string, unknown>;
}

export interface PaymentProvider {
  readonly name: PaymentProviderName;
  readonly isLive: boolean;
  createPaymentLink(
    input: CreatePaymentLinkInput,
  ): Promise<CreatePaymentLinkResult>;
  verifyWebhook(req: Request): Promise<NormalizedPaymentEvent | null>;
}

/**
 * Select the payment provider for a given invoice currency.
 * IDR routes to Xendit (QRIS, VA, e-wallet, cards); all other currencies route to Stripe.
 */
export function getPaymentProvider(currency: CurrencyCode): PaymentProvider {
  return currency === 'IDR' ? xenditProvider : stripeProvider;
}

/**
 * Generate a unique external_id matching TRD §5.2 (`tgh_{invoiceId}_{nonce}`).
 */
export function buildExternalPaymentId(
  invoiceId: string,
  nonce?: string,
): string {
  const token = nonce ?? crypto.randomBytes(6).toString('hex');
  return `tgh_${invoiceId}_${token}`;
}

export { xenditProvider } from './xendit';
export { stripeProvider } from './stripe';
