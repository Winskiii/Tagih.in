import { describe, expect, it } from 'vitest';
import { buildFromAddress } from '@/lib/email/send';
import {
  extractEmailAddress,
  isSafePublicToken,
  isValidUuid,
  sanitizeSingleLine,
  stripUnsafeControlChars,
  verifySameOrigin,
} from '@/lib/security';

describe('security helpers & email header safety', () => {
  it('extracts bare email from both plain and display-name EMAIL_FROM formats', () => {
    expect(extractEmailAddress('onboarding@resend.dev')).toBe(
      'onboarding@resend.dev'
    );
    expect(extractEmailAddress('Tagihin <onboarding@resend.dev>')).toBe(
      'onboarding@resend.dev'
    );
    expect(extractEmailAddress('"Tagihin Billing" <invoices@mail.tagihin.id>')).toBe(
      'invoices@mail.tagihin.id'
    );
  });

  it('builds a valid RFC 5322 from header without double angle brackets', () => {
    expect(
      buildFromAddress('Winski Studio', 'Tagihin <onboarding@resend.dev>')
    ).toBe('Winski Studio via Tagihin <onboarding@resend.dev>');

    expect(
      buildFromAddress('Winski Studio', 'invoices@mail.tagihin.id')
    ).toBe('Winski Studio via Tagihin <invoices@mail.tagihin.id>');

    expect(buildFromAddress(undefined, 'Tagihin <onboarding@resend.dev>')).toBe(
      'Tagihin <onboarding@resend.dev>'
    );
  });

  it('neutralizes CRLF email header injection attempts', () => {
    const malicious = 'Winski\r\nBcc: attacker@evil.com\nSubject: Hacked';
    const clean = sanitizeSingleLine(malicious);
    expect(clean).not.toContain('\r');
    expect(clean).not.toContain('\n');
    expect(buildFromAddress(malicious, 'onboarding@resend.dev')).not.toMatch(
      /[\r\n]/
    );
  });

  it('strips NUL and control characters while preserving multiline newlines', () => {
    expect(stripUnsafeControlChars('Line 1\nLine 2\0\x07')).toBe(
      'Line 1\nLine 2'
    );
  });

  it('validates UUIDs and public tokens strictly', () => {
    expect(isValidUuid('2a3cf16a-5c82-4975-9369-5a3592e85f5e')).toBe(true);
    expect(isValidUuid("' OR 1=1 --")).toBe(false);
    expect(isValidUuid('../../etc/passwd')).toBe(false);

    expect(isSafePublicToken('demo-inv-2026-0042')).toBe(true);
    expect(isSafePublicToken('abc123XYZ_-9876543210')).toBe(true);
    expect(isSafePublicToken('short')).toBe(false);
    expect(isSafePublicToken('../admin')).toBe(false);
    expect(isSafePublicToken('token<script>alert(1)</script>')).toBe(false);
  });

  it('blocks cross-site CSRF origins while allowing same-origin requests', () => {
    const sameOriginReq = new Request('https://tagihin-wjs.vercel.app/api/onboarding', {
      method: 'POST',
      headers: {
        host: 'tagihin-wjs.vercel.app',
        origin: 'https://tagihin-wjs.vercel.app',
        'sec-fetch-site': 'same-origin',
      },
    });
    expect(verifySameOrigin(sameOriginReq)).toBe(true);

    const evilOriginReq = new Request('https://tagihin-wjs.vercel.app/api/onboarding', {
      method: 'POST',
      headers: {
        host: 'tagihin-wjs.vercel.app',
        origin: 'https://evil-attacker.example',
        'sec-fetch-site': 'cross-site',
      },
    });
    expect(verifySameOrigin(evilOriginReq)).toBe(false);
  });
});
