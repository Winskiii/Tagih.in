import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import {
  completeOnboarding,
  updateBusinessProfile,
} from '@/lib/data/repository';
import { localeSchema, onboardingSchema } from '@/lib/validation/schemas';

export async function POST(request: Request) {
  try {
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

    const parsed = onboardingSchema.safeParse(body);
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

    const business = await completeOnboarding(parsed.data);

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
    const message =
      err instanceof Error ? err.message : 'Failed to complete onboarding.';
    const status = message === 'Unauthorized' ? 401 : 500;
    return NextResponse.json({ ok: false, error: message }, { status });
  }
}
