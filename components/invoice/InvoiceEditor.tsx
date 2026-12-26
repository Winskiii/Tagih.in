'use client';

import * as React from 'react';
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  ArrowLeft,
  GripVertical,
  Plus,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Link, useRouter } from '@/i18n/routing';
import ParticleButton from '@/components/kokonutui/particle-button';
import {
  Button,
  Card,
  Input,
  SegmentedTabs,
  Select,
  Textarea,
  useToast,
} from '@/components/ui';
import {
  InvoiceDocument,
  makeBusinessSnapshot,
  makeClientSnapshot,
  type InvoiceDocumentData,
} from '@/components/invoice/InvoiceDocument';
import { SendInvoiceDialog } from '@/components/invoice/InvoiceDialogs';
import { ClientDialog } from '@/components/clients/ClientDialog';
import {
  createInvoiceAction,
  updateInvoiceAction,
} from '@/app/actions/invoices';
import {
  formatMoney,
  fromMinorUnits,
  getCurrencyExponent,
  toMinorUnits,
} from '@/lib/money';
import { calculateInvoiceTotals, getTodayJakarta } from '@/lib/totals';
import { useFormDraft } from '@/lib/use-form-draft';
import { cn } from '@/lib/utils';
import type {
  BankAccount,
  Business,
  Client,
  CurrencyCode,
  DiscountType,
  InvoiceWithRelations,
  Locale,
  TaxRate,
} from '@/lib/types';

interface DraftLineItem {
  id: string;
  description: string;
  quantity: string;
  unit: string;
  unitPriceMajor: string;
}

interface SelectableTax {
  key: string;
  tax_rate_id: string | null;
  name: string;
  rate: number;
  is_withholding: boolean;
}

export interface InvoiceEditorProps {
  mode: 'create' | 'edit';
  business: Business;
  clients: Client[];
  bankAccounts: BankAccount[];
  taxRates: TaxRate[];
  initialInvoice?: InvoiceWithRelations;
  initialClientId?: string;
}

const CURRENCIES: CurrencyCode[] = ['IDR', 'USD', 'SGD', 'EUR', 'AUD'];

interface CustomDraftTax {
  key: string;
  name: string;
  rate: string;
  is_withholding: boolean;
}

function clampTaxRate(raw: string | number, fallback: number): number {
  const num = typeof raw === 'number' ? raw : Number(raw);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(100, Math.max(0, Math.round(num * 1000) / 1000));
}

function resolveTaxDisplayName(
  baseName: string,
  baseRate: number,
  effectiveRate: number
): string {
  if (effectiveRate === baseRate) return baseName;
  const escaped = String(baseRate).replace('.', '\\.');
  const re = new RegExp(`\\b${escaped}%`);
  if (re.test(baseName)) {
    return baseName.replace(re, `${effectiveRate}%`);
  }
  return baseName;
}

function addDaysYmd(ymd: string, days: number): string {
  const parts = ymd.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return ymd;
  const dt = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2] + days));
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dt.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatMinorToMajorInput(minor: number, currency: CurrencyCode): string {
  if (!minor) return '0';
  const exp = getCurrencyExponent(currency);
  const major = fromMinorUnits(minor, currency);
  return exp > 0 ? major.toFixed(exp) : String(major);
}

function makeEmptyLineItem(): DraftLineItem {
  return {
    id: `row-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    description: '',
    quantity: '1',
    unit: '',
    unitPriceMajor: '0',
  };
}

interface SortableLineRowProps {
  item: DraftLineItem;
  currency: CurrencyCode;
  docLocale: Locale;
  lineAmount: number;
  canRemove: boolean;
  onChange: (id: string, patch: Partial<DraftLineItem>) => void;
  onRemove: (id: string) => void;
  labels: {
    description: string;
    qty: string;
    unitPrice: string;
    amount: string;
  };
}

function SortableLineRow({
  item,
  currency,
  docLocale,
  lineAmount,
  canRemove,
  onChange,
  onRemove,
  labels,
}: SortableLineRowProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: item.id });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const exponent = getCurrencyExponent(currency);

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        'rounded-[16px] border border-[#ececec] bg-white p-3.5 transition-shadow',
        isDragging && 'z-20 shadow-[var(--shadow-subtle-2)]',
      )}
    >
      <div className="flex items-start gap-2.5">
        <button
          type="button"
          aria-label="Reorder line item"
          className="mt-2.5 inline-flex h-7 w-7 shrink-0 cursor-grab items-center justify-center rounded-full text-[#979799] hover:bg-[#f2f2f3] hover:text-[#17191c] active:cursor-grabbing"
          {...attributes}
          {...listeners}
        >
          <GripVertical className="h-4 w-4" strokeWidth={1.5} />
        </button>

        <div className="min-w-0 flex-1 space-y-2.5">
          <div className="flex items-start gap-2">
            <input
              type="text"
              placeholder={labels.description}
              value={item.description}
              onChange={(e) =>
                onChange(item.id, { description: e.target.value })
              }
              className="w-full rounded-[12px] border border-[#ececec] bg-white px-3 py-2 text-[14px] text-[#17191c] placeholder:text-[#a3a6af] focus:border-[#17191c] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => onRemove(item.id)}
              disabled={!canRemove}
              aria-label="Remove line item"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#777b86] transition-colors hover:bg-[#f2f2f3] hover:text-[#17191c] disabled:cursor-not-allowed disabled:opacity-35 cursor-pointer"
            >
              <Trash2 className="h-4 w-4" strokeWidth={1.5} />
            </button>
          </div>

          <div className="grid grid-cols-12 items-center gap-2">
            <div className="col-span-3">
              <label className="mb-1 block text-[11px] text-[#979799]">
                {labels.qty}
              </label>
              <input
                type="number"
                step="any"
                min="0"
                value={item.quantity}
                onChange={(e) =>
                  onChange(item.id, { quantity: e.target.value })
                }
                className="w-full rounded-[12px] border border-[#ececec] bg-white px-2.5 py-2 text-right text-[14px] text-[#17191c] tabular-nums focus:border-[#17191c] focus:outline-none"
              />
            </div>

            <div className="col-span-5">
              <label className="mb-1 block text-[11px] text-[#979799]">
                {labels.unitPrice} ({currency})
              </label>
              <input
                type="number"
                step={exponent > 0 ? '0.01' : '1'}
                min="0"
                value={item.unitPriceMajor}
                onChange={(e) =>
                  onChange(item.id, { unitPriceMajor: e.target.value })
                }
                className="w-full rounded-[12px] border border-[#ececec] bg-white px-2.5 py-2 text-right text-[14px] text-[#17191c] tabular-nums focus:border-[#17191c] focus:outline-none"
              />
            </div>

            <div className="col-span-4 text-right">
              <span className="mb-1 block text-[11px] text-[#979799]">
                {labels.amount}
              </span>
              <p className="py-2 text-[14px] font-[480] text-[#17191c] tabular-nums truncate">
                {formatMoney(lineAmount, currency, docLocale)}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function InvoiceEditor({
  mode,
  business,
  clients: initialClients,
  bankAccounts,
  taxRates,
  initialInvoice,
  initialClientId,
}: InvoiceEditorProps) {
  const t = useTranslations('invoices.editor');
  const ti = useTranslations('invoices');
  const router = useRouter();
  const { toast } = useToast();

  const today = React.useMemo(() => getTodayJakarta(), []);
  const previewNumber = React.useMemo(() => {
    if (initialInvoice?.number) return initialInvoice.number;
    const year = today.slice(0, 4);
    return `${business.invoice_prefix}-${year}-${String(business.next_invoice_seq).padStart(4, '0')}`;
  }, [business.invoice_prefix, business.next_invoice_seq, initialInvoice?.number, today]);

  const [clients, setClients] = React.useState<Client[]>(initialClients);
  const defaultClient = React.useMemo(() => {
    if (initialInvoice) {
      return initialClients.find((c) => c.id === initialInvoice.client_id) ?? null;
    }
    if (initialClientId) {
      return initialClients.find((c) => c.id === initialClientId) ?? null;
    }
    return null;
  }, [initialClientId, initialClients, initialInvoice]);

  const defaultBankId = React.useMemo(() => {
    if (initialInvoice) return initialInvoice.bank_account_id ?? '';
    return (
      bankAccounts.find((b) => b.is_default)?.id ?? bankAccounts[0]?.id ?? ''
    );
  }, [bankAccounts, initialInvoice]);

  const initialDraft = React.useMemo(() => {
    const initialItems: DraftLineItem[] =
      initialInvoice && initialInvoice.items.length > 0
        ? [...initialInvoice.items]
            .sort((a, b) => a.position - b.position)
            .map((it) => ({
              id: it.id,
              description: it.description,
              quantity: String(it.quantity),
              unit: it.unit ?? '',
              unitPriceMajor: formatMinorToMajorInput(
                it.unit_price,
                initialInvoice.currency,
              ),
            }))
        : [makeEmptyLineItem()];

    const initialDiscountInput =
      !initialInvoice || initialInvoice.discount_type === 'none'
        ? ''
        : initialInvoice.discount_type === 'percent'
          ? String(initialInvoice.discount_value / 1000)
          : formatMinorToMajorInput(
              initialInvoice.discount_value,
              initialInvoice.currency,
            );

    const initialTaxKeys = initialInvoice
      ? initialInvoice.taxes.map((tx) => {
          const match = taxRates.find(
            (tr) =>
              tr.id === tx.tax_rate_id ||
              (tr.name === tx.name &&
                tr.rate === tx.rate &&
                tr.is_withholding === tx.is_withholding),
          );
          return match ? match.id : (tx.tax_rate_id ?? `existing-${tx.id}`);
        })
      : taxRates.filter((tr) => tr.is_default).map((tr) => tr.id);

    return {
      clientId: initialInvoice?.client_id ?? defaultClient?.id ?? '',
      issueDate: initialInvoice?.issue_date ?? today,
      dueDate:
        initialInvoice?.due_date ??
        addDaysYmd(today, business.payment_terms_days || 14),
      dueDateTouched: Boolean(initialInvoice),
      currency:
        initialInvoice?.currency ??
        defaultClient?.currency ??
        business.default_currency,
      docLocale: (initialInvoice?.locale ?? defaultClient?.locale ?? 'en') as Locale,
      bankAccountId: defaultBankId,
      items: initialItems,
      discountType: (initialInvoice?.discount_type ?? 'none') as DiscountType,
      discountInput: initialDiscountInput,
      selectedTaxKeys: initialTaxKeys,
      taxRateOverrides: {} as Record<string, string>,
      customTaxes: [] as CustomDraftTax[],
      notes: initialInvoice
        ? (initialInvoice.notes ?? '')
        : (business.default_notes ?? ''),
      terms: initialInvoice
        ? (initialInvoice.terms ?? '')
        : (business.default_terms ?? ''),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialInvoice?.id]);

  const draftKey = `invoice-editor-${initialInvoice?.id ?? 'new'}`;
  const [draft, setDraft, clearDraft] = useFormDraft(draftKey, initialDraft);

  const {
    clientId,
    issueDate,
    dueDate,
    dueDateTouched,
    currency,
    docLocale,
    bankAccountId,
    items,
    discountType,
    discountInput,
    selectedTaxKeys,
    notes,
    terms,
  } = draft;
  const taxRateOverrides = React.useMemo(
    () => draft.taxRateOverrides ?? {},
    [draft.taxRateOverrides],
  );
  const customTaxes = React.useMemo(
    () => draft.customTaxes ?? [],
    [draft.customTaxes],
  );

  const [addingCustomTax, setAddingCustomTax] = React.useState(false);
  const [newTaxName, setNewTaxName] = React.useState('');
  const [newTaxRate, setNewTaxRate] = React.useState('');
  const [newTaxWithholding, setNewTaxWithholding] = React.useState(false);

  const setClientId = React.useCallback(
    (v: string) => setDraft((p) => ({ ...p, clientId: v })),
    [setDraft],
  );
  const setIssueDate = React.useCallback(
    (v: string) => setDraft((p) => ({ ...p, issueDate: v })),
    [setDraft],
  );
  const setDueDate = React.useCallback(
    (v: string) => setDraft((p) => ({ ...p, dueDate: v })),
    [setDraft],
  );
  const setDueDateTouched = React.useCallback(
    (v: boolean) => setDraft((p) => ({ ...p, dueDateTouched: v })),
    [setDraft],
  );
  const setCurrency = React.useCallback(
    (v: CurrencyCode) => setDraft((p) => ({ ...p, currency: v })),
    [setDraft],
  );
  const setDocLocale = React.useCallback(
    (v: Locale) => setDraft((p) => ({ ...p, docLocale: v })),
    [setDraft],
  );
  const setBankAccountId = React.useCallback(
    (v: string) => setDraft((p) => ({ ...p, bankAccountId: v })),
    [setDraft],
  );
  const setItems = React.useCallback(
    (updater: React.SetStateAction<DraftLineItem[]>) =>
      setDraft((p) => ({
        ...p,
        items: typeof updater === 'function' ? updater(p.items) : updater,
      })),
    [setDraft],
  );
  const setDiscountType = React.useCallback(
    (v: DiscountType) => setDraft((p) => ({ ...p, discountType: v })),
    [setDraft],
  );
  const setDiscountInput = React.useCallback(
    (v: string) => setDraft((p) => ({ ...p, discountInput: v })),
    [setDraft],
  );
  const setSelectedTaxKeys = React.useCallback(
    (updater: React.SetStateAction<string[]>) =>
      setDraft((p) => ({
        ...p,
        selectedTaxKeys:
          typeof updater === 'function' ? updater(p.selectedTaxKeys) : updater,
      })),
    [setDraft],
  );
  const setTaxRateOverride = React.useCallback(
    (key: string, nextRateStr: string) => {
      setDraft((p) => {
        const nextOverrides = { ...(p.taxRateOverrides ?? {}), [key]: nextRateStr };
        const nextSelected = p.selectedTaxKeys.includes(key)
          ? p.selectedTaxKeys
          : [...p.selectedTaxKeys, key];
        return {
          ...p,
          taxRateOverrides: nextOverrides,
          selectedTaxKeys: nextSelected,
        };
      });
    },
    [setDraft],
  );
  const handleAddInlineTax = React.useCallback(() => {
    const trimmed = newTaxName.trim();
    const rateNum = Number(newTaxRate);
    if (!trimmed || !Number.isFinite(rateNum) || rateNum < 0 || rateNum > 100) {
      toast({
        variant: 'error',
        title: 'Enter a valid tax name and rate (0–100%).',
      });
      return;
    }
    const key = `custom-tax-${Date.now()}`;
    const created: CustomDraftTax = {
      key,
      name: trimmed.slice(0, 60),
      rate: String(Math.round(rateNum * 1000) / 1000),
      is_withholding: newTaxWithholding,
    };
    setDraft((p) => ({
      ...p,
      customTaxes: [...(p.customTaxes ?? []), created],
      selectedTaxKeys: [...p.selectedTaxKeys, key],
    }));
    setNewTaxName('');
    setNewTaxRate('');
    setNewTaxWithholding(false);
    setAddingCustomTax(false);
    toast({
      variant: 'success',
      title: `${created.name} (${created.is_withholding ? '-' : '+'}${created.rate}%) added`,
    });
  }, [newTaxName, newTaxRate, newTaxWithholding, setDraft, toast]);

  const handleRemoveInlineTax = React.useCallback(
    (key: string) => {
      setDraft((p) => ({
        ...p,
        customTaxes: (p.customTaxes ?? []).filter((tx) => tx.key !== key),
        selectedTaxKeys: p.selectedTaxKeys.filter((k) => k !== key),
      }));
    },
    [setDraft],
  );

  const setNotes = React.useCallback(
    (v: string) => setDraft((p) => ({ ...p, notes: v })),
    [setDraft],
  );
  const setTerms = React.useCallback(
    (v: string) => setDraft((p) => ({ ...p, terms: v })),
    [setDraft],
  );

  // Merge active business tax rates + any existing taxes on initialInvoice + inline custom taxes
  const availableTaxes = React.useMemo<
    Array<SelectableTax & { baseName: string; baseRate: number; rawRateInput: string; isCustom?: boolean }>
  >(() => {
    const list: Array<
      SelectableTax & { baseName: string; baseRate: number; rawRateInput: string; isCustom?: boolean }
    > = taxRates.map((tr) => {
      const override = taxRateOverrides[tr.id];
      const effectiveRate =
        override !== undefined ? clampTaxRate(override, tr.rate) : tr.rate;
      return {
        key: tr.id,
        tax_rate_id: tr.id,
        baseName: tr.name,
        baseRate: tr.rate,
        name: resolveTaxDisplayName(tr.name, tr.rate, effectiveRate),
        rate: effectiveRate,
        rawRateInput: override !== undefined ? override : String(tr.rate),
        is_withholding: tr.is_withholding,
      };
    });

    if (initialInvoice) {
      for (const tx of initialInvoice.taxes) {
        const exists = list.some(
          (item) =>
            (tx.tax_rate_id && item.tax_rate_id === tx.tax_rate_id) ||
            (item.baseName === tx.name &&
              item.baseRate === tx.rate &&
              item.is_withholding === tx.is_withholding),
        );
        if (!exists) {
          const key = tx.tax_rate_id ?? `existing-${tx.id}`;
          const override = taxRateOverrides[key];
          const effectiveRate =
            override !== undefined ? clampTaxRate(override, tx.rate) : tx.rate;
          list.push({
            key,
            tax_rate_id: tx.tax_rate_id,
            baseName: tx.name,
            baseRate: tx.rate,
            name: resolveTaxDisplayName(tx.name, tx.rate, effectiveRate),
            rate: effectiveRate,
            rawRateInput: override !== undefined ? override : String(tx.rate),
            is_withholding: tx.is_withholding,
          });
        }
      }
    }

    for (const ctx of customTaxes) {
      const override = taxRateOverrides[ctx.key] ?? ctx.rate;
      const effectiveRate = clampTaxRate(override, 0);
      list.push({
        key: ctx.key,
        tax_rate_id: null,
        baseName: ctx.name,
        baseRate: Number(ctx.rate) || 0,
        name: ctx.name,
        rate: effectiveRate,
        rawRateInput: override,
        is_withholding: ctx.is_withholding,
        isCustom: true,
      });
    }

    return list;
  }, [customTaxes, initialInvoice, taxRateOverrides, taxRates]);

  // Mobile toggle: 'edit' | 'preview'
  const [mobileView, setMobileView] = React.useState<'edit' | 'preview'>('edit');

  // Dialogs & saving states
  const [clientDialogOpen, setClientDialogOpen] = React.useState(false);
  const [editingClientForEmail, setEditingClientForEmail] =
    React.useState<Client | null>(null);
  const [sendDialogOpen, setSendDialogOpen] = React.useState(false);
  const [savedInvoiceForSend, setSavedInvoiceForSend] =
    React.useState<InvoiceWithRelations | null>(initialInvoice ?? null);

  const [saving, setSaving] = React.useState(false);
  const [sendingPrep, setSendingPrep] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [autosaveState, setAutosaveState] = React.useState<
    'idle' | 'saving' | 'saved'
  >('idle');
  const [lastSavedTime, setLastSavedTime] = React.useState<string | null>(null);

  const selectedClient = React.useMemo(
    () => clients.find((c) => c.id === clientId) ?? null,
    [clients, clientId],
  );

  const selectedBank = React.useMemo(
    () => bankAccounts.find((b) => b.id === bankAccountId) ?? null,
    [bankAccounts, bankAccountId],
  );

  const activeTaxes = React.useMemo(
    () => availableTaxes.filter((tx) => selectedTaxKeys.includes(tx.key)),
    [availableTaxes, selectedTaxKeys],
  );

  const discountValueNormalized = React.useMemo(() => {
    const raw = Number(discountInput);
    if (!Number.isFinite(raw) || raw <= 0 || discountType === 'none') return 0;
    if (discountType === 'percent') {
      return Math.min(100000, Math.round(raw * 1000));
    }
    return toMinorUnits(raw, currency);
  }, [currency, discountInput, discountType]);

  const parsedItems = React.useMemo(
    () =>
      items.map((row) => {
        const qtyNum = Number(row.quantity);
        const safeQty = Number.isFinite(qtyNum) && qtyNum > 0 ? qtyNum : 0;
        const priceNum = Number(row.unitPriceMajor);
        const safeMinorPrice =
          Number.isFinite(priceNum) && priceNum >= 0
            ? toMinorUnits(priceNum, currency)
            : 0;
        return {
          ...row,
          safeQty,
          safeMinorPrice,
        };
      }),
    [currency, items],
  );

  const totals = React.useMemo(
    () =>
      calculateInvoiceTotals({
        items: parsedItems.map((it) => ({
          quantity: it.safeQty,
          unit_price: it.safeMinorPrice,
        })),
        discount_type: discountType,
        discount_value: discountValueNormalized,
        taxes: activeTaxes.map((tx) => ({
          rate: tx.rate,
          is_withholding: tx.is_withholding,
        })),
        amount_paid: initialInvoice?.amount_paid ?? 0,
      }),
    [
      activeTaxes,
      discountType,
      discountValueNormalized,
      initialInvoice?.amount_paid,
      parsedItems,
    ],
  );

  // Live preview document data
  const documentData = React.useMemo<InvoiceDocumentData>(
    () => ({
      number: previewNumber,
      status: initialInvoice?.status ?? 'draft',
      issue_date: issueDate,
      due_date: dueDate,
      currency,
      locale: docLocale,
      discount_type: discountType,
      discount_value: discountValueNormalized,
      subtotal: totals.subtotal,
      discount_total: totals.discount_total,
      tax_total: totals.tax_total,
      total: totals.total,
      amount_paid: totals.amount_paid,
      amount_due: totals.amount_due,
      notes: notes.trim() || null,
      terms: terms.trim() || null,
      public_token: initialInvoice?.public_token ?? null,
      business: makeBusinessSnapshot(business, selectedBank),
      client: makeClientSnapshot(selectedClient),
      items: parsedItems
        .filter((it) => it.description.trim() || it.safeMinorPrice > 0)
        .map((it, idx) => ({
          id: it.id,
          description: it.description,
          quantity: it.safeQty,
          unit: it.unit.trim() || null,
          unit_price: it.safeMinorPrice,
          amount: totals.item_amounts[parsedItems.indexOf(it)] ?? totals.item_amounts[idx] ?? 0,
        })),
      taxes: activeTaxes.map((tx, idx) => ({
        id: tx.key,
        name: tx.name,
        rate: tx.rate,
        is_withholding: tx.is_withholding,
        amount: totals.tax_amounts[idx] ?? 0,
      })),
    }),
    [
      activeTaxes,
      business,
      currency,
      discountType,
      discountValueNormalized,
      docLocale,
      dueDate,
      initialInvoice?.public_token,
      initialInvoice?.status,
      issueDate,
      notes,
      parsedItems,
      previewNumber,
      selectedBank,
      selectedClient,
      terms,
      totals,
    ],
  );

  // Build validated payload for server action
  const buildPayload = React.useCallback(() => {
    const validItems = parsedItems
      .filter((row) => row.description.trim().length > 0)
      .map((row, index) => ({
        position: index,
        description: row.description.trim(),
        quantity: row.safeQty > 0 ? row.safeQty : 1,
        unit: row.unit.trim() || null,
        unit_price: row.safeMinorPrice,
      }));

    return {
      client_id: clientId,
      issue_date: issueDate,
      due_date: dueDate,
      currency,
      locale: docLocale,
      discount_type: discountType,
      discount_value: discountValueNormalized,
      notes: notes.trim() || null,
      terms: terms.trim() || null,
      bank_account_id: bankAccountId || null,
      items: validItems,
      taxes: activeTaxes.map((tx) => ({
        tax_rate_id: tx.tax_rate_id,
        name: tx.name,
        rate: tx.rate,
        is_withholding: tx.is_withholding,
      })),
    };
  }, [
    activeTaxes,
    bankAccountId,
    clientId,
    currency,
    discountType,
    discountValueNormalized,
    docLocale,
    dueDate,
    issueDate,
    notes,
    parsedItems,
    terms,
  ]);

  // Debounced 3-second autosave for existing draft invoices
  const isFirstRenderRef = React.useRef(true);
  const canAutosave =
    mode === 'edit' &&
    initialInvoice?.status === 'draft' &&
    Boolean(initialInvoice?.id);

  React.useEffect(() => {
    if (!canAutosave || !initialInvoice) return;
    if (isFirstRenderRef.current) {
      isFirstRenderRef.current = false;
      return;
    }

    const payload = buildPayload();
    if (!payload.client_id || payload.items.length === 0 || payload.due_date < payload.issue_date) {
      return;
    }

    const timer = setTimeout(async () => {
      setAutosaveState('saving');
      const res = await updateInvoiceAction(initialInvoice.id, payload);
      if (res.ok) {
        setSavedInvoiceForSend(res.data);
        const now = new Date();
        const hh = String(now.getHours()).padStart(2, '0');
        const mm = String(now.getMinutes()).padStart(2, '0');
        setLastSavedTime(`${hh}:${mm}`);
        setAutosaveState('saved');
      } else {
        setAutosaveState('idle');
      }
    }, 3000);

    return () => clearTimeout(timer);
  }, [buildPayload, canAutosave, initialInvoice]);

  // Drag-and-drop sensors
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    setItems((prev) => {
      const oldIndex = prev.findIndex((row) => row.id === active.id);
      const newIndex = prev.findIndex((row) => row.id === over.id);
      if (oldIndex === -1 || newIndex === -1) return prev;
      return arrayMove(prev, oldIndex, newIndex);
    });
  }

  function handleClientChange(newClientId: string) {
    setClientId(newClientId);
    const chosen = clients.find((c) => c.id === newClientId);
    if (chosen && mode === 'create') {
      const updates: string[] = [];
      if (chosen.currency && chosen.currency !== currency) {
        setCurrency(chosen.currency);
        updates.push(chosen.currency);
      }
      if (chosen.locale && chosen.locale !== docLocale) {
        setDocLocale(chosen.locale);
        updates.push(chosen.locale.toUpperCase());
      }
      if (updates.length > 0) {
        toast({
          variant: 'default',
          title: `Applied ${chosen.company || chosen.name} defaults (${updates.join(' · ')})`,
          duration: 2800,
        });
      }
    }
  }

  function handleIssueDateChange(nextIssue: string) {
    setIssueDate(nextIssue);
    if (!dueDateTouched && nextIssue) {
      setDueDate(addDaysYmd(nextIssue, business.payment_terms_days || 14));
    }
  }

  function handleLineChange(id: string, patch: Partial<DraftLineItem>) {
    setItems((prev) =>
      prev.map((row) => (row.id === id ? { ...row, ...patch } : row)),
    );
  }

  function handleAddLine() {
    setItems((prev) => [...prev, makeEmptyLineItem()]);
  }

  function handleRemoveLine(id: string) {
    setItems((prev) => (prev.length > 1 ? prev.filter((r) => r.id !== id) : prev));
  }

  function toggleTax(key: string) {
    setSelectedTaxKeys((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key],
    );
  }

  function validateClientSide(): string | null {
    if (!clientId) return 'Select a client before saving.';
    if (!issueDate || !dueDate) return 'Issue date and due date are required.';
    if (dueDate < issueDate) return 'Due date must be on or after issue date.';
    const hasLine = items.some((row) => row.description.trim().length > 0);
    if (!hasLine) return 'Add at least one line item with a description.';
    return null;
  }

  async function persistInvoice(): Promise<InvoiceWithRelations | null> {
    const clientErr = validateClientSide();
    if (clientErr) {
      setError(clientErr);
      toast({ variant: 'error', title: clientErr });
      return null;
    }
    setError(null);
    const payload = buildPayload();

    const targetId = savedInvoiceForSend?.id ?? initialInvoice?.id;
    const res = targetId
      ? await updateInvoiceAction(targetId, payload)
      : await createInvoiceAction(payload);

    if (!res.ok) {
      setError(res.error);
      toast({ variant: 'error', title: res.error });
      return null;
    }

    setSavedInvoiceForSend(res.data);
    clearDraft();
    return res.data;
  }

  async function handleSave() {
    setSaving(true);
    try {
      const saved = await persistInvoice();
      if (!saved) {
        throw new Error('Validation failed');
      }
      toast({
        variant: 'success',
        title:
          mode === 'create'
            ? `Draft ${saved.number} saved`
            : `Invoice ${saved.number} updated`,
      });
      window.setTimeout(() => {
        router.push(`/app/invoices/${saved.id}`);
      }, 360);
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveAndOpenSend() {
    setSendingPrep(true);
    try {
      const saved = await persistInvoice();
      if (!saved) {
        throw new Error('Validation failed');
      }
      setSendDialogOpen(true);
    } finally {
      setSendingPrep(false);
    }
  }

  const isSentEdit =
    mode === 'edit' &&
    initialInvoice &&
    initialInvoice.status !== 'draft' &&
    initialInvoice.status !== 'paid' &&
    initialInvoice.status !== 'void';

  const clientMissingEmail = Boolean(selectedClient && !selectedClient.email);

  const formContent = (
    <div className="space-y-5">
      {isSentEdit && (
        <div
          role="status"
          className="rounded-[16px] border-l-2 border-[#5d2a1a] bg-[#fbe1d1] px-4 py-3 text-[14px] leading-[1.45] text-[#5d2a1a]"
        >
          {t('sentEditWarning')}
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-[16px] border-l-2 border-[#5d2a1a] bg-[#fbe1d1] px-4 py-3 text-[14px] text-[#5d2a1a]"
        >
          {error}
        </div>
      )}

      {/* 1. Client Card */}
      <Card variant="neutral" padding="md">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[16px] font-[480] text-[#17191c]">
            {t('client')}
          </h2>
          <Button
            variant="link"
            size="sm"
            className="text-[14px]"
            onClick={() => {
              setEditingClientForEmail(null);
              setClientDialogOpen(true);
            }}
          >
            {t('newClientInline')}
          </Button>
        </div>

        <div className="mt-3">
          <Select
            aria-label={t('client')}
            value={clientId}
            onChange={(e) => handleClientChange(e.target.value)}
          >
            <option value="">{t('selectClient')}</option>
            {clients.map((c) => (
              <option key={c.id} value={c.id}>
                {c.company ? `${c.company} — ${c.name}` : c.name}
              </option>
            ))}
          </Select>

          {clientMissingEmail && selectedClient && (
            <div className="mt-2.5 flex items-center justify-between gap-2 rounded-[12px] bg-white px-3.5 py-2 text-[13px] text-[#6b6f7a]">
              <span>Add an email address to send this invoice.</span>
              <button
                type="button"
                onClick={() => {
                  setEditingClientForEmail(selectedClient);
                  setClientDialogOpen(true);
                }}
                className="font-[480] text-[#17191c] underline-offset-4 hover:underline cursor-pointer whitespace-nowrap"
              >
                Add email →
              </button>
            </div>
          )}
        </div>
      </Card>

      {/* 2. Details Card */}
      <Card variant="neutral" padding="md">
        <h2 className="text-[16px] font-[480] text-[#17191c]">
          {t('details')}
        </h2>
        <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <Input
            type="date"
            label={t('issueDate')}
            value={issueDate}
            onChange={(e) => handleIssueDateChange(e.target.value)}
          />
          <Input
            type="date"
            label={t('dueDate')}
            min={issueDate}
            value={dueDate}
            onChange={(e) => {
              setDueDate(e.target.value);
              setDueDateTouched(true);
            }}
          />
          <Select
            label={t('currency')}
            value={currency}
            onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
          >
            {CURRENCIES.map((code) => (
              <option key={code} value={code}>
                {code}
              </option>
            ))}
          </Select>
          <Select
            label={t('language')}
            value={docLocale}
            onChange={(e) => setDocLocale(e.target.value as Locale)}
          >
            <option value="en">English</option>
            <option value="id">Bahasa Indonesia</option>
          </Select>
          {bankAccounts.length > 0 && (
            <Select
              label={t('bankAccount')}
              containerClassName="sm:col-span-2"
              value={bankAccountId}
              onChange={(e) => setBankAccountId(e.target.value)}
            >
              <option value="">None</option>
              {bankAccounts.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.bank_name} · {b.account_number} ({b.account_name})
                </option>
              ))}
            </Select>
          )}
        </div>
      </Card>

      {/* 3. Line Items Card */}
      <Card variant="neutral" padding="md">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[16px] font-[480] text-[#17191c]">
            {t('lineItems')}
          </h2>
          <span className="text-[13px] text-[#777b86] tabular-nums">
            {items.length} {items.length === 1 ? 'item' : 'items'}
          </span>
        </div>

        <div className="mt-4 space-y-2.5">
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext
              items={items.map((it) => it.id)}
              strategy={verticalListSortingStrategy}
            >
              {items.map((item, idx) => (
                <SortableLineRow
                  key={item.id}
                  item={item}
                  currency={currency}
                  docLocale={docLocale}
                  lineAmount={totals.item_amounts[idx] ?? 0}
                  canRemove={items.length > 1}
                  onChange={handleLineChange}
                  onRemove={handleRemoveLine}
                  labels={{
                    description: t('description'),
                    qty: t('qty'),
                    unitPrice: t('unitPrice'),
                    amount: t('amount'),
                  }}
                />
              ))}
            </SortableContext>
          </DndContext>
        </div>

        <div className="mt-3.5">
          <Button
            variant="ghost"
            size="sm"
            leftIcon={<Plus className="h-4 w-4" strokeWidth={1.75} />}
            onClick={handleAddLine}
          >
            {t('addLine')}
          </Button>
        </div>
      </Card>

      {/* 4. Adjustments (Discount & Taxes) */}
      <Card variant="neutral" padding="md">
        <h2 className="text-[16px] font-[480] text-[#17191c]">
          {t('adjustments')}
        </h2>

        <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <Select
            label={t('discount')}
            value={discountType}
            onChange={(e) => {
              const next = e.target.value as DiscountType;
              setDiscountType(next);
              if (next === 'none') setDiscountInput('');
            }}
          >
            <option value="none">{t('discountNone')}</option>
            <option value="percent">{t('discountPercent')}</option>
            <option value="fixed">{t('discountFixed')}</option>
          </Select>

          {discountType !== 'none' && (
            <Input
              type="number"
              step={
                discountType === 'percent'
                  ? '0.1'
                  : getCurrencyExponent(currency) > 0
                    ? '0.01'
                    : '1'
              }
              min="0"
              max={discountType === 'percent' ? '100' : undefined}
              label={
                discountType === 'percent'
                  ? 'Percentage (%)'
                  : `Amount (${currency})`
              }
              placeholder={discountType === 'percent' ? '10' : '0'}
              value={discountInput}
              onChange={(e) => setDiscountInput(e.target.value)}
              className="tabular-nums"
            />
          )}
        </div>

        <div className="mt-4">
          <div className="mb-2 flex items-center justify-between gap-2">
            <p className="text-[14px] font-[450] text-[#17191c]">
              {t('taxes')}
            </p>
            {!addingCustomTax && (
              <button
                type="button"
                onClick={() => setAddingCustomTax(true)}
                className="inline-flex items-center gap-1 text-[13px] font-[450] text-[#17191c] underline-offset-4 hover:underline cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Add custom tax</span>
              </button>
            )}
          </div>
          <div className="space-y-2">
            {availableTaxes.map((tx) => {
              const checked = selectedTaxKeys.includes(tx.key);
              const rateInputId = `invoice-tax-rate-${tx.key}`;
              return (
                <div
                  key={tx.key}
                  className={cn(
                    'flex items-center justify-between gap-3 rounded-[16px] border px-3.5 py-2 text-[14px] transition-colors',
                    checked
                      ? 'border-[#17191c] bg-white text-[#17191c]'
                      : 'border-[#ececec] bg-white/70 text-[#777b86] hover:bg-white',
                  )}
                >
                  <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 py-0.5">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleTax(tx.key)}
                      className="h-4 w-4 shrink-0 rounded accent-[#17191c] cursor-pointer"
                    />
                    <span className="truncate font-[450] text-[#17191c]">
                      {tx.name}
                    </span>
                    {tx.is_withholding && (
                      <span className="shrink-0 text-[12px] text-[#777b86]">
                        (withholding)
                      </span>
                    )}
                  </label>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <span
                      aria-hidden="true"
                      className="text-[13px] font-[450] text-[#777b86]"
                    >
                      {tx.is_withholding ? '−' : '+'}
                    </span>
                    <label htmlFor={rateInputId} className="sr-only">
                      {tx.name} percentage rate
                    </label>
                    <input
                      id={rateInputId}
                      type="number"
                      step="0.1"
                      min="0"
                      max="100"
                      value={tx.rawRateInput}
                      onChange={(e) => setTaxRateOverride(tx.key, e.target.value)}
                      onBlur={(e) => {
                        const clamped = clampTaxRate(e.target.value, tx.baseRate);
                        setTaxRateOverride(tx.key, String(clamped));
                      }}
                      className="w-[70px] rounded-[10px] border border-[#ececec] bg-[#fafafb] px-2 py-1 text-right text-[13px] font-[450] text-[#17191c] tabular-nums transition-colors focus:border-[#17191c] focus:bg-white focus:outline-none"
                    />
                    <span className="text-[13px] text-[#777b86]">%</span>
                    {tx.isCustom && (
                      <button
                        type="button"
                        onClick={() => handleRemoveInlineTax(tx.key)}
                        aria-label={`Remove ${tx.name}`}
                        className="ml-0.5 inline-flex h-7 w-7 items-center justify-center rounded-full text-[#777b86] hover:bg-[#f2f2f3] hover:text-[#17191c] cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {addingCustomTax && (
            <div className="mt-3 space-y-3 rounded-[16px] border border-[#ececec] bg-white p-3.5">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Input
                  label="Tax name"
                  placeholder="e.g. PPN 12%, Service tax"
                  value={newTaxName}
                  onChange={(e) => setNewTaxName(e.target.value)}
                />
                <Input
                  type="number"
                  step="0.1"
                  min="0"
                  max="100"
                  label="Rate (%)"
                  placeholder="12"
                  className="tabular-nums"
                  value={newTaxRate}
                  onChange={(e) => setNewTaxRate(e.target.value)}
                />
              </div>
              <label className="flex cursor-pointer items-center gap-2 text-[13px] text-[#17191c]">
                <input
                  type="checkbox"
                  checked={newTaxWithholding}
                  onChange={(e) => setNewTaxWithholding(e.target.checked)}
                  className="h-4 w-4 rounded accent-[#17191c]"
                />
                <span>Withholding tax (subtracts from total)</span>
              </label>
              <div className="flex items-center gap-2">
                <Button variant="primary" size="sm" onClick={handleAddInlineTax}>
                  Add tax
                </Button>
                <Button
                  variant="subtle"
                  size="sm"
                  onClick={() => setAddingCustomTax(false)}
                >
                  Cancel
                </Button>
              </div>
            </div>
          )}

          {(totals.discount_total > 0 || activeTaxes.length > 0) && (
            <p className="mt-3 text-[12.5px] text-[#6b6f7a] tabular-nums">
              {totals.discount_total > 0 && (
                <span>
                  Discount: −{formatMoney(totals.discount_total, currency, docLocale)}
                </span>
              )}
              {totals.discount_total > 0 && activeTaxes.length > 0 && ' · '}
              {activeTaxes.length > 0 && (
                <span>
                  Net tax: {totals.tax_total >= 0 ? '+' : '−'}
                  {formatMoney(Math.abs(totals.tax_total), currency, docLocale)}
                </span>
              )}
            </p>
          )}
        </div>
      </Card>

      {/* 5. Notes & Terms */}
      <Card variant="neutral" padding="md">
        <h2 className="text-[16px] font-[480] text-[#17191c]">
          {t('notesAndTerms')}
        </h2>
        <div className="mt-4 space-y-3.5">
          <Textarea
            label={t('notes')}
            rows={2}
            placeholder="Thank you for your business."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
          <Textarea
            label={t('terms')}
            rows={2}
            placeholder="Payment is due within 14 days."
            value={terms}
            onChange={(e) => setTerms(e.target.value)}
          />
        </div>
      </Card>
    </div>
  );

  return (
    <div className="pb-20 lg:pb-0">
      {/* Top Editor Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Link
            href={
              initialInvoice
                ? `/app/invoices/${initialInvoice.id}`
                : '/app/invoices'
            }
            className="inline-flex items-center gap-1.5 text-[14px] text-[#777b86] transition-colors hover:text-[#17191c]"
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={1.5} />
            <span>{ti('title')}</span>
          </Link>

          <div className="mt-2 flex flex-wrap items-baseline gap-3">
            <h1 className="font-serif-display text-[32px] md:text-[44px] leading-[1.3] tracking-[-0.66px] text-[#17191c]">
              {mode === 'create' ? (
                <>
                  New invoice
                </>
              ) : (
                <>
                  Edit {previewNumber}
                </>
              )}
            </h1>

            {canAutosave && autosaveState !== 'idle' && (
              <span className="text-[13px] text-[#777b86] tabular-nums">
                {autosaveState === 'saving'
                  ? t('saving')
                  : `${t('savedAt')} · ${lastSavedTime}`}
              </span>
            )}
          </div>
        </div>

        {/* Desktop Action Bar */}
        <div className="hidden items-center gap-3 lg:flex">
          <ParticleButton
            variant="ghost"
            size="md"
            onClick={handleSave}
            disabled={saving || sendingPrep}
            pendingLabel={t('saving')}
            successLabel={t('savedAt')}
            errorLabel="Check form"
          >
            {mode === 'create' || initialInvoice?.status === 'draft'
              ? t('saveDraft')
              : t('saveChanges')}
          </ParticleButton>
          <ParticleButton
            variant="primary"
            size="md"
            leftIcon={<Send className="h-4 w-4" strokeWidth={1.6} aria-hidden="true" />}
            onClick={handleSaveAndOpenSend}
            disabled={saving || sendingPrep || clientMissingEmail}
            pendingLabel="Preparing…"
            successLabel="Ready"
            errorLabel="Check details"
          >
            {t('sendInvoice')}
          </ParticleButton>
        </div>
      </div>

      {/* Mobile Edit / Preview Segmented Toggle */}
      <div className="mt-6 flex items-center justify-between lg:hidden">
        <SegmentedTabs
          value={mobileView}
          onChange={setMobileView}
          items={[
            { value: 'edit', label: t('edit') },
            { value: 'preview', label: t('preview') },
          ]}
        />
        <span className="text-[15px] font-[480] text-[#17191c] tabular-nums">
          {formatMoney(totals.amount_due, currency, docLocale)}
        </span>
      </div>

      {/* 12-Col Split Workspace */}
      <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
        <div
          className={cn(
            'lg:col-span-5',
            mobileView === 'preview' && 'hidden lg:block',
          )}
        >
          {formContent}
        </div>

        <div
          className={cn(
            'lg:col-span-7 lg:sticky lg:top-24',
            mobileView === 'edit' && 'hidden lg:block',
          )}
        >
          <InvoiceDocument data={documentData} compact />
        </div>
      </div>

      {/* Sticky Mobile Action Bar */}
      <div className="fixed inset-x-0 bottom-[58px] z-20 flex items-center justify-end gap-2.5 border-t border-[#ececec] bg-white/95 px-6 py-3 backdrop-blur-sm lg:hidden">
        <ParticleButton
          variant="ghost"
          size="sm"
          onClick={handleSave}
          disabled={saving || sendingPrep}
          pendingLabel={t('saving')}
          successLabel={t('savedAt')}
          errorLabel="Check form"
        >
          {mode === 'create' || initialInvoice?.status === 'draft'
            ? t('saveDraft')
            : t('saveChanges')}
        </ParticleButton>
        <ParticleButton
          variant="primary"
          size="sm"
          leftIcon={<Send className="h-3.5 w-3.5" strokeWidth={1.6} aria-hidden="true" />}
          onClick={handleSaveAndOpenSend}
          disabled={saving || sendingPrep || clientMissingEmail}
          pendingLabel="Preparing…"
          successLabel="Ready"
          errorLabel="Check details"
        >
          {t('sendInvoice')}
        </ParticleButton>
      </div>

      {/* Inline New / Edit Client Dialog */}
      <ClientDialog
        open={clientDialogOpen}
        onOpenChange={setClientDialogOpen}
        client={editingClientForEmail}
        defaultCurrency={business.default_currency}
        defaultLocale={docLocale}
        onSuccess={(savedClient) => {
          setClients((prev) => {
            const exists = prev.some((c) => c.id === savedClient.id);
            if (exists) {
              return prev.map((c) =>
                c.id === savedClient.id ? savedClient : c,
              );
            }
            return [...prev, savedClient].sort((a, b) =>
              (a.company ?? a.name).localeCompare(b.company ?? b.name),
            );
          });
          setClientId(savedClient.id);
          if (savedClient.currency && mode === 'create') {
            setCurrency(savedClient.currency);
          }
          if (savedClient.locale && mode === 'create') {
            setDocLocale(savedClient.locale);
          }
        }}
      />

      {/* Send Invoice Dialog */}
      {savedInvoiceForSend && (
        <SendInvoiceDialog
          open={sendDialogOpen}
          onOpenChange={setSendDialogOpen}
          invoice={savedInvoiceForSend}
          mode="send"
          onSent={(updated) => {
            clearDraft();
            router.push(`/app/invoices/${updated.id}`);
          }}
        />
      )}
    </div>
  );
}
