'use client';

import * as React from 'react';
import { useSearchParams } from 'next/navigation';
import { Mail, ArrowRight, Eye, EyeOff, KeyRound, FileCheck2 } from 'lucide-react';
import { useTranslations, useLocale } from 'next-intl';
import { Link, useRouter } from '@/i18n/routing';
import { Logo } from '@/components/ui/Logo';
import { Card } from '@/components/ui/Card';
import { Button, buttonStyles } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { useToast } from '@/components/ui/Toast';
import { LanguageSwitcher } from '@/components/layout/LanguageSwitcher';
import { useFormDraft } from '@/lib/use-form-draft';

function LoginFormContent() {
  const t = useTranslations('auth');
  const tNav = useTranslations('nav');
  const locale = useLocale();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();

  const [email, setEmail, clearLoginDraft] = useFormDraft<string>('login', '');
  const [authMode, setAuthMode] = React.useState<'magic' | 'password'>('magic');
  const [password, setPassword] = React.useState('');
  const [showPassword, setShowPassword] = React.useState(false);
  const [ageConsent, setAgeConsent] = React.useState(false);
  const ageConsentRef = React.useRef<HTMLInputElement>(null);
  const [otpCode, setOtpCode] = React.useState('');
  const [loadingEmail, setLoadingEmail] = React.useState(false);
  const [loadingPassword, setLoadingPassword] = React.useState(false);
  const [loadingOtp, setLoadingOtp] = React.useState(false);
  const [loadingGoogle, setLoadingGoogle] = React.useState(false);
  const [emailSent, setEmailSent] = React.useState(false);

  const claimToken = React.useMemo(() => {
    const raw = searchParams.get('claim')?.trim();
    return raw ? raw : null;
  }, [searchParams]);

  React.useEffect(() => {
    if (!claimToken || typeof window === 'undefined') return;
    try {
      window.sessionStorage.setItem('tagihin:pending-claim', claimToken);
    } catch {
      // Ignore storage quota / private-mode errors
    }
  }, [claimToken]);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(() => {
    const err = searchParams.get('error');
    if (err === 'expired') {
      return locale === 'id'
        ? 'Tautan masuk sudah kedaluwarsa atau dibuka di profil browser berbeda. Minta tautan baru lalu buka di browser yang sama.'
        : 'Sign-in link expired or opened in a different browser profile. Request a new link and open it in the same browser.';
    }
    if (err) {
      return locale === 'id'
        ? 'Gagal masuk. Silakan coba lagi.'
        : 'Sign-in could not be completed. Please try again.';
    }
    return null;
  });

  React.useEffect(() => {
    if (typeof window === 'undefined' || !window.location.hash) return;
    const hashParams = new URLSearchParams(window.location.hash.slice(1));
    const hashErrorCode = hashParams.get('error_code');
    if (hashErrorCode === 'otp_expired') {
      setErrorMessage(
        locale === 'id'
          ? 'Tautan masuk sudah kedaluwarsa atau sudah pernah diklik/di-prefetch email. Silakan kirim ulang tautan baru atau masukkan kode verifikasi dari email.'
          : 'Sign-in link expired or was already used. Please request a fresh link or enter the verification code from your email.'
      );
    }
  }, [locale]);

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const isDemoMode = !supabaseUrl || !supabaseAnonKey;

  const ageConsentErrorMessage =
    locale === 'id'
      ? 'Mohon konfirmasi usia minimal 18 tahun (atau persetujuan orang tua/wali) serta setujui Syarat & Ketentuan dan Kebijakan Privasi sebelum melanjutkan.'
      : 'Please confirm you are at least 18 years old (or have parental/guardian consent) and agree to the Terms of Service and Privacy Policy before continuing.';

  const handleMagicLink = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const trimmed = email.trim();
    if (!trimmed || !trimmed.includes('@')) {
      setErrorMessage(
        locale === 'id'
          ? 'Masukkan alamat email yang valid.'
          : 'Please enter a valid email address.'
      );
      return;
    }

    if (!ageConsent) {
      setErrorMessage(ageConsentErrorMessage);
      ageConsentRef.current?.focus();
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
      setErrorMessage(
        locale === 'id'
          ? 'Gagal mengirim tautan masuk saat ini. Silakan coba lagi.'
          : 'Unable to send sign-in link right now.'
      );
    } finally {
      setLoadingEmail(false);
    }
  };

  const handlePasswordSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const trimmed = email.trim();
    if (!trimmed || !trimmed.includes('@')) {
      setErrorMessage(
        locale === 'id'
          ? 'Masukkan alamat email yang valid.'
          : 'Please enter a valid email address.'
      );
      return;
    }

    if (!password || password.length < 6) {
      setErrorMessage(
        locale === 'id'
          ? 'Masukkan kata sandi akun terdaftar kamu.'
          : 'Please enter your registered account password.'
      );
      return;
    }

    if (isDemoMode) {
      router.push('/app/dashboard');
      return;
    }

    setLoadingPassword(true);
    try {
      const { createBrowserClient } = await import('@supabase/ssr');
      const supabase = createBrowserClient(supabaseUrl, supabaseAnonKey);
      const { error } = await supabase.auth.signInWithPassword({
        email: trimmed,
        password,
      });

      if (error) {
        setErrorMessage(
          locale === 'id'
            ? 'Email atau kata sandi salah. Opsi ini khusus akun yang sudah terdaftar dan telah mengatur kata sandi — gunakan tautan masuk untuk mendaftar akun baru.'
            : 'Invalid email or password. Password sign-in is only for registered accounts that have set a password — use magic link to sign up.'
        );
      } else {
        clearLoginDraft();
        if (typeof window !== 'undefined') {
          // Only clear form drafts; never remove 'tagihin:pending-claim'
          for (let i = window.sessionStorage.length - 1; i >= 0; i--) {
            const k = window.sessionStorage.key(i);
            if (k && k.startsWith('tagihin:draft:')) {
              window.sessionStorage.removeItem(k);
            }
          }
        }
        setPassword('');
        router.push('/app/dashboard');
        router.refresh();
      }
    } catch {
      setErrorMessage(
        locale === 'id'
          ? 'Gagal masuk dengan kata sandi. Silakan coba lagi.'
          : 'Unable to sign in with password right now.'
      );
    } finally {
      setLoadingPassword(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    const token = otpCode.replace(/\s+/g, '').trim();
    if (!token || !/^\d{6,10}$/.test(token) || !supabaseUrl || !supabaseAnonKey) {
      setErrorMessage(
        locale === 'id'
          ? 'Masukkan kode verifikasi (6–8 digit) dari emailmu.'
          : 'Please enter the verification code (6–8 digits) from your email.'
      );
      return;
    }

    setLoadingOtp(true);
    try {
      const { createBrowserClient } = await import('@supabase/ssr');
      const supabase = createBrowserClient(supabaseUrl, supabaseAnonKey);
      const { error } = await supabase.auth.verifyOtp({
        email: email.trim(),
        token,
        type: 'email',
      });
      if (error) {
        setErrorMessage(error.message);
      } else {
        clearLoginDraft();
        if (typeof window !== 'undefined') {
          // Only clear form drafts; never remove 'tagihin:pending-claim'
          for (let i = window.sessionStorage.length - 1; i >= 0; i--) {
            const k = window.sessionStorage.key(i);
            if (k && k.startsWith('tagihin:draft:')) {
              window.sessionStorage.removeItem(k);
            }
          }
        }
        router.push('/app/dashboard');
        router.refresh();
      }
    } catch {
      setErrorMessage(
        locale === 'id'
          ? 'Kode tidak valid atau sudah kedaluwarsa.'
          : 'Invalid or expired code.'
      );
    } finally {
      setLoadingOtp(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setErrorMessage(null);
    if (!ageConsent) {
      setErrorMessage(ageConsentErrorMessage);
      ageConsentRef.current?.focus();
      return;
    }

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
      setErrorMessage(
        locale === 'id'
          ? 'Gagal memulai masuk dengan Google.'
          : 'Unable to start Google sign-in.'
      );
      setLoadingGoogle(false);
    }
  };

  const ageConsentField = (
    <div className="rounded-[16px] border border-[#ececec] bg-white px-3.5 py-3">
      <label className="flex cursor-pointer items-start gap-3 text-[13px] leading-[1.45] text-[#6b6f7a]">
        <input
          ref={ageConsentRef}
          type="checkbox"
          checked={ageConsent}
          onChange={(e) => {
            const next = e.target.checked;
            setAgeConsent(next);
            if (next && errorMessage === ageConsentErrorMessage) {
              setErrorMessage(null);
            }
          }}
          className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer rounded border-[#d4d5d8] accent-[#17191c]"
        />
        <span>
          {locale === 'id' ? (
            <>
              Saya berusia minimal 18 tahun (atau memiliki persetujuan orang
              tua/wali) dan menyetujui{' '}
              <Link
                href="/terms"
                className="font-[450] text-[#17191c] underline underline-offset-4 hover:opacity-75"
              >
                Syarat &amp; Ketentuan
              </Link>{' '}
              serta{' '}
              <Link
                href="/privacy"
                className="font-[450] text-[#17191c] underline underline-offset-4 hover:opacity-75"
              >
                Kebijakan Privasi
              </Link>
              .
            </>
          ) : (
            <>
              I confirm I am at least 18 years old (or have parental/guardian
              consent) and agree to the{' '}
              <Link
                href="/terms"
                className="font-[450] text-[#17191c] underline underline-offset-4 hover:opacity-75"
              >
                Terms of Service
              </Link>{' '}
              and{' '}
              <Link
                href="/privacy"
                className="font-[450] text-[#17191c] underline underline-offset-4 hover:opacity-75"
              >
                Privacy Policy
              </Link>
              .
            </>
          )}
        </span>
      </label>
    </div>
  );

  return (
    <div className="flex min-h-screen flex-col bg-white text-[#17191c]">
      <header className="mx-auto flex h-20 w-full max-w-[1200px] items-center justify-between px-6 lg:px-10">
        <Link href="/" aria-label="Tagihin home">
          <Logo size="md" />
        </Link>
        <LanguageSwitcher />
      </header>

      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto flex w-full max-w-[480px] flex-1 flex-col justify-center px-6 py-12 focus:outline-none"
      >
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

        {claimToken && (
          <div
            role="status"
            className="mb-5 flex items-start gap-3 rounded-[20px] border border-[#ececec] bg-[#fafafb] px-4 py-3.5 text-[14px] leading-[1.45] text-[#17191c]"
          >
            <span
              aria-hidden="true"
              className="mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#fbe1d1] text-[#5d2a1a]"
            >
              <FileCheck2 className="h-4 w-4" strokeWidth={1.6} />
            </span>
            <p className="pt-0.5 text-[#17191c]">
              {locale === 'id'
                ? 'Masuk atau buat akun gratis untuk menyimpan invoice kamu ke riwayat dashboard Tagihin.'
                : 'Sign in or create a free account to save your invoice to your Tagihin dashboard.'}
            </p>
          </div>
        )}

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
                <ArrowRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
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
              <div
                aria-hidden="true"
                className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[#f2f2f3] text-[#17191c]"
              >
                <Mail className="h-5 w-5" strokeWidth={1.5} />
              </div>
              <h2 className="font-serif-display mt-4 text-[28px] leading-[1.2] text-[#17191c]">
                {t('checkEmailTitle')}
              </h2>
              <p className="mt-2 text-[15px] leading-[1.45] text-[#777b86]">
                {t('checkEmailBody')}
              </p>

              {!isDemoMode && (
                <form
                  onSubmit={handleVerifyOtp}
                  className="mt-5 space-y-3 border-t border-[#ececec] pt-5 text-left"
                >
                  <Input
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    label={
                      locale === 'id'
                        ? 'Atau masukkan kode verifikasi dari email'
                        : 'Or enter the verification code from your email'
                    }
                    placeholder="123456"
                    value={otpCode}
                    onChange={(e) =>
                      setOtpCode(e.target.value.replace(/[^\d]/g, ''))
                    }
                    maxLength={10}
                  />
                  <Button
                    type="submit"
                    variant="primary"
                    size="md"
                    loading={loadingOtp}
                    className="w-full"
                  >
                    {locale === 'id' ? 'Verifikasi kode' : 'Verify code'}
                  </Button>
                </form>
              )}

              <div className="mt-5 flex flex-wrap justify-center gap-3">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setEmailSent(false)}
                >
                  {locale === 'id' ? 'Gunakan email lain' : 'Use another email'}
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
            <form
              onSubmit={
                authMode === 'password' ? handlePasswordSignIn : handleMagicLink
              }
              className="space-y-4"
              noValidate
            >
              <Input
                type="email"
                label={t('emailLabel')}
                placeholder={t('emailPlaceholder')}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                required
              />

              {authMode === 'password' && (
                <div className="space-y-1.5">
                  <Input
                    type={showPassword ? 'text' : 'password'}
                    label={locale === 'id' ? 'Kata sandi' : 'Password'}
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="current-password"
                    className="pr-12"
                    rightAddon={
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-pressed={showPassword}
                        aria-label={
                          showPassword
                            ? locale === 'id'
                              ? 'Sembunyikan kata sandi'
                              : 'Hide password'
                            : locale === 'id'
                              ? 'Tampilkan kata sandi'
                              : 'Show password'
                        }
                        className="-mr-1.5 inline-flex h-8 w-8 items-center justify-center rounded-full text-[#777b86] transition-colors hover:bg-[#f2f2f3] hover:text-[#17191c] cursor-pointer"
                      >
                        {showPassword ? (
                          <EyeOff className="h-4 w-4" strokeWidth={1.6} aria-hidden="true" />
                        ) : (
                          <Eye className="h-4 w-4" strokeWidth={1.6} aria-hidden="true" />
                        )}
                      </button>
                    }
                    required
                  />
                  <p className="text-[12.5px] leading-[1.45] text-[#6b6f7a]">
                    {locale === 'id'
                      ? 'Khusus akun yang sudah terdaftar. Untuk mendaftar akun baru, gunakan tautan masuk.'
                      : 'For already registered accounts only. Use magic link to create a new account.'}
                  </p>
                </div>
              )}

              {/* Option above the primary submit button: toggle Password mode for registered accounts */}
              <div className="flex items-center justify-between pt-0.5">
                <button
                  type="button"
                  onClick={() => {
                    setErrorMessage(null);
                    setAuthMode((prev) =>
                      prev === 'magic' ? 'password' : 'magic'
                    );
                  }}
                  className="inline-flex items-center gap-1.5 text-[13.5px] font-[450] text-[#17191c] underline-offset-4 hover:underline cursor-pointer"
                >
                  <KeyRound
                    className="h-3.5 w-3.5 text-[#777b86]"
                    strokeWidth={1.6}
                    aria-hidden="true"
                  />
                  {authMode === 'magic'
                    ? locale === 'id'
                      ? 'Sudah punya akun? Masuk dengan kata sandi'
                      : 'Already registered? Sign in with password'
                    : locale === 'id'
                      ? 'Gunakan tautan masuk (daftar / tanpa sandi)'
                      : 'Use magic link instead (sign up / passwordless)'}
                </button>
              </div>

              {authMode === 'magic' && ageConsentField}

              <Button
                type="submit"
                variant={isDemoMode ? 'ghost' : 'primary'}
                size="lg"
                loading={authMode === 'password' ? loadingPassword : loadingEmail}
                className="w-full"
              >
                {authMode === 'password'
                  ? locale === 'id'
                    ? 'Masuk dengan kata sandi'
                    : 'Sign in with password'
                  : t('sendMagicLink')}
              </Button>

              {authMode === 'password' && (
                <div className="space-y-3 pt-1">
                  <div className="flex items-center gap-3">
                    <div className="h-px flex-1 bg-[#e2e2e5]" />
                    <span className="text-[12px] text-[#979799]">
                      {locale === 'id' ? 'atau' : 'or'}
                    </span>
                    <div className="h-px flex-1 bg-[#e2e2e5]" />
                  </div>
                  {ageConsentField}
                </div>
              )}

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

        {isDemoMode && (
          <p className="mt-6 text-center text-[14px] text-[#6b6f7a]">
            Want to preview the onboarding flow?{' '}
            <Link
              href="/onboarding"
              className="text-[#17191c] underline-offset-4 hover:underline"
            >
              Try setup →
            </Link>
          </p>
        )}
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
