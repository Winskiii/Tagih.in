'use server';

import { revalidatePath } from 'next/cache';
import {
  archiveClient,
  createClient,
  updateClient,
} from '@/lib/data/repository';
import { clientSchema, type ClientInput } from '@/lib/validation/schemas';
import type { Client } from '@/lib/types';

export type ActionResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string };

function revalidateClientPaths(clientId?: string) {
  const paths = ['/app/clients', '/app/invoices', '/app/dashboard'];
  if (clientId) {
    paths.push(`/app/clients/${clientId}`);
  }
  for (const p of paths) {
    revalidatePath(p);
    revalidatePath(`/id${p}`);
  }
}

export async function createClientAction(
  input: Partial<ClientInput>,
): Promise<ActionResult<Client>> {
  const parsed = clientSchema.safeParse(input);
  if (!parsed.success) {
    const firstError =
      parsed.error.issues[0]?.message ?? 'Please check the client details.';
    return { ok: false, error: firstError };
  }

  try {
    const client = await createClient(parsed.data);
    revalidateClientPaths(client.id);
    return { ok: true, data: client };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Failed to create client.',
    };
  }
}

export async function updateClientAction(
  id: string,
  input: Partial<ClientInput>,
): Promise<ActionResult<Client>> {
  const parsed = clientSchema.safeParse(input);
  if (!parsed.success) {
    const firstError =
      parsed.error.issues[0]?.message ?? 'Please check the client details.';
    return { ok: false, error: firstError };
  }

  try {
    const client = await updateClient(id, parsed.data);
    revalidateClientPaths(id);
    return { ok: true, data: client };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Failed to update client.',
    };
  }
}

export async function archiveClientAction(
  id: string,
): Promise<ActionResult<Client>> {
  try {
    const client = await archiveClient(id);
    revalidateClientPaths(id);
    return { ok: true, data: client };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Failed to archive client.',
    };
  }
}
