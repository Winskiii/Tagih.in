import crypto from 'node:crypto';
import { Resend } from 'resend';
import { extractEmailAddress, sanitizeSingleLine } from '@/lib/security';

export interface EmailAttachment {
  filename: string;
  content: Buffer | string;
  contentType?: string;
}

export interface SendTagihinEmailInput {
  to: string | string[];
  cc?: string[];
  replyTo?: string | null;
  fromName?: string;
  subject: string;
  html: string;
  text: string;
  attachments?: EmailAttachment[];
}

export interface SendTagihinEmailResult {
  id: string;
  demo: boolean;
  status: 'sent' | 'failed';
  error?: string;
}

/**
 * Builds a valid RFC 5322 `from` header even when EMAIL_FROM already
 * includes a display name like `Tagihin <onboarding@resend.dev>`.
 */
export function buildFromAddress(
  fromName?: string,
  configuredFrom?: string,
): string {
  const rawFrom =
    configuredFrom ?? process.env.EMAIL_FROM ?? 'onboarding@resend.dev';
  const email = extractEmailAddress(rawFrom) || 'onboarding@resend.dev';
  const cleanName = sanitizeSingleLine(fromName, 80).replace(/["<>\\]/g, '');

  if (cleanName) {
    return `${cleanName} via Tagihin <${email}>`;
  }
  return `Tagihin <${email}>`;
}

function sanitizeRecipients(input: string | string[]): string | string[] {
  if (Array.isArray(input)) {
    return input
      .map((addr) => extractEmailAddress(addr))
      .filter(Boolean);
  }
  return extractEmailAddress(input);
}

/**
 * Send a transactional email via Resend when `RESEND_API_KEY` is configured.
 * Falls back cleanly to a deterministic demo result when unconfigured.
 */
export async function sendTagihinEmail(
  input: SendTagihinEmailInput,
): Promise<SendTagihinEmailResult> {
  const apiKey = process.env.RESEND_API_KEY?.trim();

  if (!apiKey) {
    const demoId = `demo-msg-${crypto.randomBytes(6).toString('hex')}`;
    return {
      id: demoId,
      demo: true,
      status: 'sent',
    };
  }

  try {
    const resend = new Resend(apiKey);
    const cleanCc = input.cc
      ?.map((addr) => extractEmailAddress(addr))
      .filter(Boolean);
    const cleanReplyTo = input.replyTo
      ? extractEmailAddress(input.replyTo)
      : undefined;

    const { data, error } = await resend.emails.send({
      from: buildFromAddress(input.fromName),
      to: sanitizeRecipients(input.to),
      cc: cleanCc && cleanCc.length > 0 ? cleanCc : undefined,
      replyTo: cleanReplyTo || undefined,
      subject: sanitizeSingleLine(input.subject, 200),
      html: input.html,
      text: input.text,
      attachments: input.attachments?.map((att) => ({
        filename: sanitizeSingleLine(att.filename, 120),
        content: att.content,
        contentType: att.contentType,
      })),
    });

    if (error || !data) {
      return {
        id: '',
        demo: false,
        status: 'failed',
        error: error?.message || 'Unknown email delivery error',
      };
    }

    return {
      id: data.id,
      demo: false,
      status: 'sent',
    };
  } catch (err) {
    return {
      id: '',
      demo: false,
      status: 'failed',
      error: err instanceof Error ? err.message : 'Email send threw an error',
    };
  }
}
