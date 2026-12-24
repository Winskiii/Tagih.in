const clean = (value: string | undefined): string => (value ?? '').trim();

export const env = {
  get NEXT_PUBLIC_SITE_URL(): string {
    return clean(process.env.NEXT_PUBLIC_SITE_URL) || 'http://localhost:3000';
  },
  get NEXT_PUBLIC_SUPABASE_URL(): string {
    return clean(process.env.NEXT_PUBLIC_SUPABASE_URL);
  },
  get NEXT_PUBLIC_SUPABASE_ANON_KEY(): string {
    return clean(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
  },
  get SUPABASE_SERVICE_ROLE_KEY(): string {
    return clean(process.env.SUPABASE_SERVICE_ROLE_KEY);
  },
  get UPSTASH_REDIS_REST_URL(): string {
    return clean(process.env.UPSTASH_REDIS_REST_URL);
  },
  get UPSTASH_REDIS_REST_TOKEN(): string {
    return clean(process.env.UPSTASH_REDIS_REST_TOKEN);
  },
  get RESEND_API_KEY(): string {
    return clean(process.env.RESEND_API_KEY);
  },
  get EMAIL_FROM(): string {
    return clean(process.env.EMAIL_FROM) || 'invoices@mail.tagihin.id';
  },
  get XENDIT_SECRET_KEY(): string {
    return clean(process.env.XENDIT_SECRET_KEY);
  },
  get XENDIT_WEBHOOK_TOKEN(): string {
    return clean(process.env.XENDIT_WEBHOOK_TOKEN);
  },
  get STRIPE_SECRET_KEY(): string {
    return clean(process.env.STRIPE_SECRET_KEY);
  },
  get STRIPE_WEBHOOK_SECRET(): string {
    return clean(process.env.STRIPE_WEBHOOK_SECRET);
  },
  get CRON_SECRET(): string {
    const explicit = clean(process.env.CRON_SECRET);
    if (explicit) return explicit;
    return isDemoMode() ? 'dev-cron-secret' : '';
  },
};

export function isSupabaseConfigured(): boolean {
  const url = clean(process.env.NEXT_PUBLIC_SUPABASE_URL);
  const anonKey = clean(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
  return Boolean(url && anonKey);
}

export function isDemoMode(): boolean {
  return !isSupabaseConfigured();
}

export function isXenditConfigured(): boolean {
  return Boolean(clean(process.env.XENDIT_SECRET_KEY));
}

export function isStripeConfigured(): boolean {
  return Boolean(clean(process.env.STRIPE_SECRET_KEY));
}

export function isResendConfigured(): boolean {
  return Boolean(clean(process.env.RESEND_API_KEY));
}

export function isUpstashConfigured(): boolean {
  return Boolean(
    clean(process.env.UPSTASH_REDIS_REST_URL) &&
      clean(process.env.UPSTASH_REDIS_REST_TOKEN)
  );
}

export function getSiteUrl(): string {
  const raw = clean(process.env.NEXT_PUBLIC_SITE_URL) || 'http://localhost:3000';
  return raw.replace(/\/+$/, '');
}
