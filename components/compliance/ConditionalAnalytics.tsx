'use client';

import * as React from 'react';
import { Analytics } from '@vercel/analytics/next';
import {
  COOKIE_CONSENT_CHANGE_EVENT,
  COOKIE_CONSENT_STORAGE_KEY,
  readCookieConsent,
  type CookieConsentPreference,
} from '@/components/compliance/CookieConsentBanner';

export function ConditionalAnalytics() {
  const [analyticsAllowed, setAnalyticsAllowed] = React.useState(false);

  React.useEffect(() => {
    const initial = readCookieConsent();
    setAnalyticsAllowed(Boolean(initial?.analytics));

    const handleConsentChange = (event: Event) => {
      const custom = event as CustomEvent<CookieConsentPreference>;
      setAnalyticsAllowed(Boolean(custom.detail?.analytics));
    };

    const handleStorageChange = (event: StorageEvent) => {
      if (event.key === COOKIE_CONSENT_STORAGE_KEY) {
        const latest = readCookieConsent();
        setAnalyticsAllowed(Boolean(latest?.analytics));
      }
    };

    window.addEventListener(COOKIE_CONSENT_CHANGE_EVENT, handleConsentChange);
    window.addEventListener('storage', handleStorageChange);

    return () => {
      window.removeEventListener(
        COOKIE_CONSENT_CHANGE_EVENT,
        handleConsentChange
      );
      window.removeEventListener('storage', handleStorageChange);
    };
  }, []);

  if (!analyticsAllowed) {
    return null;
  }

  return <Analytics />;
}
