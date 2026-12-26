'use client';

import * as React from 'react';
import { ArrowRight, Check, Loader2, X } from 'lucide-react';
import { useLocale } from 'next-intl';
import { Link, useRouter } from '@/i18n/routing';
import { useToast } from '@/components/ui/Toast';
import type { Locale } from '@/lib/types';

const PENDING_CLAIM_KEY = 'tagihin:pending-claim';

type ClaimState =
  | { status: 'idle' }
  | { status: 'claiming' }
  | { status: 'claimed'; invoiceId: string; alreadyClaimed: boolean }
  | { status: 'dismissed' };

const COPY: Record<
  Locale,
  {
    claiming: string;
    claimedTitle: string;
    claimedDesc: string;
    viewInvoice: string;
    dismiss: string;
    toastTitle: string;
    toastDesc: string;
  }
> = {
  en: {
    claiming: 'Saving your guest invoice to your Tagihin dashboard…',
    claimedTitle: 'Your invoice has been saved to your dashboard.',
    claimedDesc:
      'Client details and line items are now stored safely in your workspace.',
    viewInvoice: 'View invoice',
    dismiss: 'Dismiss banner',
    toastTitle: 'Invoice imported to dashboard',
    toastDesc: 'Your guest invoice is now saved in your workspace.',
  },
  id: {
    claiming: 'Menyimpan invoice tamu kamu ke dashboard Tagihin…',
    claimedTitle: 'Invoice kamu berhasil disimpan ke dashboard.',
    claimedDesc:
      'Detail klien dan rincian item kini tersimpan aman di ruang kerjamu.',
    viewInvoice: 'Lihat invoice',
    dismiss: 'Tutup pemberitahuan',
    toastTitle: 'Invoice berhasil diimpor ke dashboard',
    toastDesc: 'Invoice kamu kini tersimpan di riwayat dashboard.',
  },
};

export function GuestClaimBanner() {
  const rawLocale = useLocale();
  const locale: Locale = rawLocale === 'id' ? 'id' : 'en';
  const copy = COPY[locale];
  const router = useRouter();
  const { toast } = useToast();

  const [state, setState] = React.useState<ClaimState>({ status: 'idle' });
  const startedRef = React.useRef(false);

  React.useEffect(() => {
    if (startedRef.current) return;

    let token: string | null = null;
    try {
      token = window.sessionStorage.getItem(PENDING_CLAIM_KEY);
    } catch {
      return;
    }

    const trimmed = token?.trim();
    if (!trimmed) return;

    startedRef.current = true;
    setState({ status: 'claiming' });

    let cancelled = false;

    const clearPending = () => {
      try {
        window.sessionStorage.removeItem(PENDING_CLAIM_KEY);
      } catch {
        // Ignore storage errors
      }
    };

    async function runClaim(publicToken: string) {
      try {
        const res = await fetch('/api/guest/claim', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'same-origin',
          body: JSON.stringify({ public_token: publicToken }),
        });

        const data = (await res.json().catch(() => null)) as {
          ok?: boolean;
          invoice_id?: string;
          already_claimed?: boolean;
        } | null;

        if (cancelled) return;

        if (res.ok && data?.ok && data.invoice_id) {
          clearPending();
          setState({
            status: 'claimed',
            invoiceId: data.invoice_id,
            alreadyClaimed: Boolean(data.already_claimed),
          });
          toast({
            variant: 'success',
            title: copy.toastTitle,
            description: copy.toastDesc,
          });
          router.refresh();
          return;
        }

        // Clear key gracefully on 404, 409 (already claimed), or 4xx without nagging
        if (res.status >= 400 && res.status < 500) {
          clearPending();
        }
        setState({ status: 'idle' });
      } catch {
        if (!cancelled) {
          setState({ status: 'idle' });
        }
      }
    }

    void runClaim(trimmed);

    return () => {
      cancelled = true;
    };
  }, [copy.toastDesc, copy.toastTitle, router, toast]);

  if (state.status === 'idle' || state.status === 'dismissed') {
    return null;
  }

  if (state.status === 'claiming') {
    return (
      <div
        role="status"
        aria-live="polite"
        className="mb-6 flex items-center gap-3 rounded-[20px] border border-[#ececec] bg-[#f2f2f3] px-5 py-4 text-[14px] text-[#17191c]"
      >
        <Loader2
          className="h-4 w-4 shrink-0 animate-spin text-[#777b86]"
          aria-hidden="true"
        />
        <span>{copy.claiming}</span>
      </div>
    );
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="mb-6 flex flex-col gap-3 rounded-[20px] border border-[#ececec] bg-[#fbe1d1] px-5 py-4 text-[#5d2a1a] sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className="steep-check-pop mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#17191c] text-white"
        >
          <Check className="h-4 w-4" strokeWidth={2} />
        </span>
        <div className="min-w-0">
          <p className="text-[15px] font-[500] leading-[1.35]">
            {copy.claimedTitle}
          </p>
          <p className="mt-0.5 text-[13px] leading-[1.45] text-[#5d2a1a]/85">
            {copy.claimedDesc}
          </p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2 self-end sm:self-center">
        <Link
          href={`/app/invoices/${state.invoiceId}`}
          className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#17191c] px-4 text-[13px] font-normal text-white transition-colors hover:bg-[#2a2d31] whitespace-nowrap"
        >
          <span>{copy.viewInvoice}</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
        <button
          type="button"
          onClick={() => setState({ status: 'dismissed' })}
          aria-label={copy.dismiss}
          className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[#5d2a1a]/75 transition-colors hover:bg-[#5d2a1a]/10 hover:text-[#5d2a1a] cursor-pointer"
        >
          <X className="h-4 w-4" strokeWidth={1.6} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
