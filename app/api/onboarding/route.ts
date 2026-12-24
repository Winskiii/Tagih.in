import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import {
  completeOnboarding,
  updateBusinessProfile,
} from '@/lib/data/repository';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { verifySameOrigin } from '@/lib/security';
import { localeSchema, onboardingSchema } from '@/lib/validation/schemas';

const OPTIONAL_TEXT_FIELDS = [
  'legal_name',
  'email',
  'phone',
  'address_line1',
  'address_line2',
  'city',
  'province',
  'postal_code',
  'npwp',
  'default_notes',
  'default_terms',
  'bank_name',
  'account_name',
  'account_number',
] as const;

function normalizeOnboardingPayload(
  raw: Record<string, unknown>
): Record<string, unknown> {
  const normalized: Record<string, unknown> = { ...raw };

  // Support legacy `business_name` alias alongside `name`
  if (
    (normalized.name === undefined || normalized.name === '') &&
    typeof normalized.business_name === 'string'
  ) {
    normalized.name = normalized.business_name;
  }
  if (typeof normalized.name === 'string') {
    normalized.name = normalized.name.trim();
  }

  // Convert blank / whitespace-only optional text fields to null for Postgres CHECK safety
  for (const key of OPTIONAL_TEXT_FIELDS) {
    const val = normalized[key];
    if (typeof val === 'string') {
      const trimmed = val.trim();
      normalized[key] = trimmed.length > 0 ? trimmed : null;
    }
  }

  // Normalize country to 2-char uppercase ('ID' default if blank)
  if (typeof normalized.country === 'string') {
    const trimmed = normalized.country.trim().toUpperCase();
    normalized.country = trimmed.length > 0 ? trimmed : 'ID';
  } else if (normalized.country === null) {
    normalized.country = 'ID';
  }

  // Normalize invoice_prefix to uppercase ('INV' default if blank)
  if (typeof normalized.invoice_prefix === 'string') {
    const trimmed = normalized.invoice_prefix.trim().toUpperCase();
    normalized.invoice_prefix = trimmed.length > 0 ? trimmed : 'INV';
  } else if (normalized.invoice_prefix === null) {
    normalized.invoice_prefix = 'INV';
  }

  return normalized;
}

export async function POST(request: Request) {
  try {
    if (!verifySameOrigin(request)) {
      return NextResponse.json(
        { ok: false, error: 'Invalid request origin.' },
        { status: 403 }
      );
    }

    const rl = await checkRateLimit({
      key: `onboarding:${getClientIp(request)}`,
      limit: 20,
      windowSeconds: 600,
    });
    if (!rl.allowed) {
      return NextResponse.json(
        { ok: false, error: 'Too many requests. Please try again shortly.' },
        { status: 429, headers: { 'Retry-After': String(rl.resetSeconds) } }
      );
    }

    const body = (await request.json().catch(() => null)) as Record<
      string,
      unknown
    > | null;

    if (!body || typeof body !== 'object') {
      return NextResponse.json(
        { ok: false, error: 'Invalid JSON request body.' },
        { status: 400 }
      );
    }

    const normalizedBody = normalizeOnboardingPayload(body);
    const parsed = onboardingSchema.safeParse(normalizedBody);
    if (!parsed.success) {
      return NextResponse.json(
        {
          ok: false,
          error:
            parsed.error.issues[0]?.message ?? 'Invalid onboarding details.',
          issues: parsed.error.issues,
        },
        { status: 400 }
      );
    }

    const business = await completeOnboarding({
      ...parsed.data,
      address_line2:
        typeof normalizedBody.address_line2 === 'string' ||
        normalizedBody.address_line2 === null
          ? (normalizedBody.address_line2 as string | null)
          : undefined,
      postal_code:
        typeof normalizedBody.postal_code === 'string' ||
        normalizedBody.postal_code === null
          ? (normalizedBody.postal_code as string | null)
          : undefined,
    });

    if (body.locale !== undefined) {
      const parsedLocale = localeSchema.safeParse(body.locale);
      if (parsedLocale.success) {
        await updateBusinessProfile({ locale: parsedLocale.data });
      }
    }

    revalidatePath('/[locale]/app/dashboard', 'page');
    revalidatePath('/[locale]/app/settings', 'page');

    return NextResponse.json({ ok: true, business });
  } catch (err) {
    const rawMessage =
      err instanceof Error ? err.message : 'Failed to complete onboarding.';
    const message = rawMessage.includes('businesses_npwp_check')
      ? 'NPWP must be 15–20 digits, dots, or hyphens (or left blank).'
      : rawMessage.includes('businesses_invoice_prefix_check')
        ? 'Invoice prefix must be 1–10 uppercase letters, digits, or hyphens.'
        : rawMessage;
    const status = rawMessage === 'Unauthorized' ? 401 : 500;
    return NextResponse.json({ ok: false, error: message }, { status });
  }
}
