'use client';

import * as React from 'react';
import { useSearchParams } from 'next/navigation';
import { Mail, ArrowRight } from 'lucide-react';
import { useTranslations, useLocale } from 'next-intl';
import { Link, useRouter } from '@/i18n/routing';
import { Logo } from '@/components/ui/Logo';
import { Card } from '@/components/ui/Card';
import { Button, buttonStyles } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { useToast } from '@/components/ui/Toast';
import { LanguageSwitcher } from '@/components/layout/LanguageSwitcher';

function LoginFormContent() {
  const t = useTranslations('auth');
  const tNav = useTranslations('nav');
  const locale = useLocale();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();

  const [email, setEmail] = React.useState('');
  const [loadingEmail, setLoadingEmail] = React.useState(false);
  const [loadingGoogle, setLoadingGoogle] = React.useState(false);
  const [emailSent, setEmailSent] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(() => {
    const err = searchParams.get('error');
    if (err === 'expired') return 'Link expired. Please request a new sign-in link.';
    if (err) return 'Sign-in could not be completed. Please try again.';
    return null;
  });

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const isDemoMode = !supabaseUrl || !supabaseAnonKey;

  const handleMagicLink = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const trimmed = email.trim();
    if (!trimmed || !trimmed.includes('@')) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }

    if (isDemoMode) {
      setEmailSent(true);
      toast({
        title: 'Demo Mode active',
        description: 'No email sent — enter the Winston Studio demo workspace directly.',
        variant: 'success',
      });
      return;
    }

    setLoadingEmail(true);
    try {
      const { createBrowserClient } = await import('@supabase/ssr');
      const supabase = createBrowserClient(supabaseUrl, supabaseAnonKey);
      const callbackPrefix = locale === 'id' ? '/id' : '';
      const redirectTo = `${window.location.origin}${callbackPrefix}/auth/callback`;
      const { error } = await supabase.auth.signInWithOtp({
        email: trimmed,
        options: { emailRedirectTo: redirectTo },
      });
      if (error) {
        setErrorMessage(error.message);
      } else {
        setEmailSent(true);
      }
    } catch {
      setErrorMessage('Unable to send sign-in link right now.');
    } finally {
      setLoadingEmail(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setErrorMessage(null);
    if (isDemoMode) {
      router.push('/app/dashboard');
      return;
    }

    setLoadingGoogle(true);
    try {
      const { createBrowserClient } = await import('@supabase/ssr');
      const supabase = createBrowserClient(supabaseUrl, supabaseAnonKey);
      const callbackPrefix = locale === 'id' ? '/id' : '';
      const redirectTo = `${window.location.origin}${callbackPrefix}/auth/callback`;
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo },
      });
      if (error) {
        setErrorMessage(error.message);
        setLoadingGoogle(false);
      }
    } catch {
      setErrorMessage('Unable to start Google sign-in.');
      setLoadingGoogle(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-white text-[#17191c]">
      <header className="mx-auto flex h-20 w-full max-w-[1200px] items-center justify-between px-6 lg:px-10">
        <Link href="/" aria-label="Tagihin home">
          <Logo size="md" />
        </Link>
        <LanguageSwitcher />
      </header>

      <main className="mx-auto flex w-full max-w-[480px] flex-1 flex-col justify-center px-6 py-12">
        <div className="mb-8 text-center">
          {isDemoMode && (
            <div className="mb-4 flex justify-center">
              <Badge variant="neutral">{tNav('demoBadge')}</Badge>
            </div>
          )}
          <h1 className="font-serif-display text-[40px] font-normal leading-[1.15] tracking-[-0.66px] text-[#17191c] sm:text-[44px]">
            {t('welcomeBack')}
          </h1>
          <p className="mt-3 text-[16px] leading-[1.45] text-[#777b86]">
            {t('subtitle')}
          </p>
        </div>

        <Card variant="neutral" padding="lg">
          {isDemoMode && (
            <div className="mb-6">
              <Link
                href="/app/dashboard"
                className={buttonStyles({
                  variant: 'primary',
                  size: 'lg',
                  className: 'w-full',
                })}
              >
                <span>{t('continueDemo')}</span>
                <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
              </Link>
              <p className="mt-3 text-center text-[13px] leading-[1.45] text-[#6b6f7a]">
                {t('demoNotice')}
              </p>
              <div className="my-6 flex items-center gap-3">
                <div className="h-px flex-1 bg-[#e2e2e5]" />
                <span className="text-[12px] text-[#979799]">or sign in with email</span>
                <div className="h-px flex-1 bg-[#e2e2e5]" />
              </div>
            </div>
          )}

          {errorMessage && (
            <div
              role="alert"
              className="mb-5 rounded-[16px] border-l-2 border-[#5d2a1a] bg-[#fbe1d1] px-4 py-3 text-[14px] leading-[1.4] text-[#5d2a1a]"
            >
              {errorMessage}
            </div>
          )}

          {emailSent ? (
            <div className="rounded-[20px] bg-white p-6 text-center">
              <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[#f2f2f3] text-[#17191c]">
                <Mail className="h-5 w-5" strokeWidth={1.5} />
              </div>
              <h2 className="font-serif-display mt-4 text-[28px] leading-[1.2] text-[#17191c]">
                {t('checkEmailTitle')}
              </h2>
              <p className="mt-2 text-[15px] leading-[1.45] text-[#777b86]">
                {t('checkEmailBody')}
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setEmailSent(false)}
                >
                  Use another email
                </Button>
                {isDemoMode && (
                  <Link
                    href="/app/dashboard"
                    className={buttonStyles({ variant: 'primary', size: 'sm' })}
                  >
                    {t('continueDemo')}
                  </Link>
                )}
              </div>
            </div>
          ) : (
            <form onSubmit={handleMagicLink} className="space-y-4" noValidate>
              <Input
                type="email"
                label={t('emailLabel')}
                placeholder={t('emailPlaceholder')}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                required
              />

              <Button
                type="submit"
                variant={isDemoMode ? 'ghost' : 'primary'}
                size="lg"
                loading={loadingEmail}
                className="w-full"
              >
                {t('sendMagicLink')}
              </Button>

              <Button
                type="button"
                variant="ghost"
                size="lg"
                loading={loadingGoogle}
                onClick={handleGoogleSignIn}
                className="w-full bg-white border-[#ececec] hover:bg-[#fafafb]"
              >
                <svg
                  aria-hidden="true"
                  className="h-4 w-4 text-[#17191c]"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                >
                  <path d="M21.35 11.1h-9.18v2.98h5.27c-.23 1.48-1.74 4.35-5.27 4.35-3.17 0-5.76-2.62-5.76-5.85s2.59-5.85 5.76-5.85c1.81 0 3.02.77 3.71 1.43l2.53-2.44C16.79 4.2 14.69 3.3 12.17 3.3 7.21 3.3 3.2 7.31 3.2 12.27s4.01 8.97 8.97 8.97c5.18 0 8.61-3.64 8.61-8.77 0-.59-.06-1.04-.14-1.37z" />
                </svg>
                {t('continueWithGoogle')}
              </Button>
            </form>
          )}
        </Card>

        <p className="mt-6 text-center text-[14px] text-[#6b6f7a]">
          Want to preview the onboarding flow?{' '}
          <Link
            href="/onboarding"
            className="text-[#17191c] underline-offset-4 hover:underline"
          >
            Try setup →
          </Link>
        </p>
      </main>
    </div>
  );
}

export default function LoginPage() {
  return (
    <React.Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-white text-[#777b86]">
          Loading…
        </div>
      }
    >
      <LoginFormContent />
    </React.Suspense>
  );
}
