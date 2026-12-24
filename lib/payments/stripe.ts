import Stripe from 'stripe';
import type { CurrencyCode } from '../types';
import type {
  CreatePaymentLinkInput,
  CreatePaymentLinkResult,
  NormalizedPaymentEvent,
  PaymentProvider,
} from './provider';

function getStripeClient(): Stripe {
  const secretKey = process.env.STRIPE_SECRET_KEY?.trim();
  if (!secretKey) {
    throw new Error(
      'STRIPE_SECRET_KEY is not configured. Check provider.isLive before calling Stripe.',
    );
  }
  return new Stripe(secretKey);
}

function asCurrencyCode(value: unknown): CurrencyCode {
  const upper = String(value ?? 'USD').toUpperCase();
  if (
    upper === 'IDR' ||
    upper === 'USD' ||
    upper === 'SGD' ||
    upper === 'EUR' ||
    upper === 'AUD'
  ) {
    return upper;
  }
  return 'USD';
}

export function parseStripeEvent(
  event: Pick<Stripe.Event, 'id' | 'type' | 'created' | 'data'>,
): NormalizedPaymentEvent | null {
  const rawObject = event.data?.object as unknown as Record<string, unknown> | undefined;
  if (!rawObject) {
    return null;
  }

  if (
    event.type !== 'checkout.session.completed' &&
    event.type !== 'checkout.session.expired'
  ) {
    const metadata = (rawObject.metadata ?? {}) as Record<string, string>;
    return {
      provider: 'stripe',
      eventId: event.id,
      eventType: 'ignored',
      rawEventType: event.type,
      externalId:
        metadata.external_id ||
        (typeof rawObject.client_reference_id === 'string'
          ? rawObject.client_reference_id
          : String(rawObject.id ?? '')),
      providerRef: typeof rawObject.id === 'string' ? rawObject.id : null,
      invoiceId: metadata.invoice_id ?? null,
      amount: 0,
      currency: asCurrencyCode(rawObject.currency),
      method: 'card',
      reference: null,
      paidAt: new Date((event.created ?? Math.floor(Date.now() / 1000)) * 1000),
      payload: rawObject,
    };
  }

  const session = rawObject as unknown as Stripe.Checkout.Session;
  const metadata = session.metadata ?? {};
  const externalId =
    metadata.external_id || session.client_reference_id || session.id;

  const isCompleted = event.type === 'checkout.session.completed';
  const eventType: NormalizedPaymentEvent['eventType'] = isCompleted
    ? session.payment_status === 'paid' || session.payment_status === 'no_payment_required'
      ? 'paid'
      : 'ignored'
    : 'expired';

  const paymentIntentRef =
    typeof session.payment_intent === 'string'
      ? session.payment_intent
      : session.payment_intent?.id ?? session.id;

  return {
    provider: 'stripe',
    eventId: event.id,
    eventType,
    rawEventType: event.type,
    externalId,
    providerRef: session.id,
    invoiceId: metadata.invoice_id ?? null,
    amount: typeof session.amount_total === 'number' ? session.amount_total : 0,
    currency: asCurrencyCode(session.currency),
    method: 'card',
    reference: paymentIntentRef,
    paidAt: new Date((event.created ?? Math.floor(Date.now() / 1000)) * 1000),
    payload: rawObject,
  };
}

export function createStripeProvider(): PaymentProvider {
  return {
    name: 'stripe',

    get isLive(): boolean {
      return Boolean(process.env.STRIPE_SECRET_KEY?.trim());
    },

    async createPaymentLink(
      input: CreatePaymentLinkInput,
    ): Promise<CreatePaymentLinkResult> {
      const stripe = getStripeClient();

      // Stripe Checkout expires_at must be between 30 minutes and 24 hours from now.
      const clampedDuration = Math.min(
        Math.max(input.durationSeconds ?? 86400, 1800),
        86400,
      );
      const expiresAtUnix = Math.floor(Date.now() / 1000) + clampedDuration;
      const productName = input.invoiceNumber
        ? `Invoice ${input.invoiceNumber}`
        : input.description;

      const session = await stripe.checkout.sessions.create({
        mode: 'payment',
        client_reference_id: input.externalId,
        customer_email: input.payerEmail || undefined,
        line_items: [
          {
            price_data: {
              currency: input.currency.toLowerCase(),
              product_data: {
                name: productName,
                description: input.description,
              },
              unit_amount: input.amount,
            },
            quantity: 1,
          },
        ],
        metadata: {
          invoice_id: input.invoiceId,
          external_id: input.externalId,
          ...(input.invoiceNumber
            ? { invoice_number: input.invoiceNumber }
            : {}),
        },
        success_url: input.successUrl,
        cancel_url: input.failureUrl,
        expires_at: expiresAtUnix,
      });

      if (!session.url) {
        throw new Error('Stripe Checkout Session did not return a URL.');
      }

      return {
        provider: 'stripe',
        externalId: input.externalId,
        providerRef: session.id,
        url: session.url,
        expiresAt: new Date((session.expires_at ?? expiresAtUnix) * 1000),
      };
    },

    async verifyWebhook(req: Request): Promise<NormalizedPaymentEvent | null> {
      const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET?.trim();
      const signature = req.headers.get('stripe-signature');

      if (!webhookSecret || !signature || !process.env.STRIPE_SECRET_KEY?.trim()) {
        return null;
      }

      const rawBody = await req.text();
      const stripe = getStripeClient();

      let event: Stripe.Event;
      try {
        event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
      } catch {
        return null;
      }

      return parseStripeEvent(event);
    },
  };
}

export const stripeProvider: PaymentProvider = createStripeProvider();
