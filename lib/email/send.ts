import crypto from 'node:crypto';
import { Resend } from 'resend';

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

function buildFromAddress(fromName?: string): string {
  const email = process.env.EMAIL_FROM?.trim() || 'invoices@mail.tagihin.id';
  if (fromName?.trim()) {
    const safeName = fromName.trim().replace(/["<>]/g, '');
    return `"${safeName} via Tagihin" <${email}>`;
  }
  return `Tagihin <${email}>`;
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
    const { data, error } = await resend.emails.send({
      from: buildFromAddress(input.fromName),
      to: input.to,
      cc: input.cc && input.cc.length > 0 ? input.cc : undefined,
      replyTo: input.replyTo || undefined,
      subject: input.subject,
      html: input.html,
      text: input.text,
      attachments: input.attachments?.map((att) => ({
        filename: att.filename,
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
