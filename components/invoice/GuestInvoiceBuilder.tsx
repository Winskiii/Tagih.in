'use client';

import * as React from 'react';
import {
  ArrowDown,
  ArrowUp,
  Building2,
  Check,
  Copy,
  Download,
  ExternalLink,
  FileText,
  Landmark,
  MessageCircle,
  Plus,
  Printer,
  RotateCcw,
  Sparkles,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import { useLocale } from 'next-intl';
import { Link, useRouter } from '@/i18n/routing';
import ParticleButton from '@/components/kokonutui/particle-button';
import {
  Button,
  Card,
  Input,
  Modal,
  SegmentedTabs,
  Select,
  Textarea,
  useToast,
} from '@/components/ui';
import {
  InvoiceDocument,
  type InvoiceDocumentData,
} from '@/components/invoice/InvoiceDocument';
import {
  formatMoney,
  getCurrencyExponent,
  toMinorUnits,
} from '@/lib/money';
import { calculateInvoiceTotals, getTodayJakarta } from '@/lib/totals';
import { useFormDraft } from '@/lib/use-form-draft';
import {
  buildWhatsAppInvoiceUrl,
  normalizeWhatsAppPhone,
} from '@/lib/whatsapp';
import { cn } from '@/lib/utils';
import type {
  CurrencyCode,
  DiscountType,
  InvoiceWithRelations,
  Locale,
} from '@/lib/types';

const PENDING_CLAIM_KEY = 'tagihin:pending-claim';
const CURRENCIES: CurrencyCode[] = ['IDR', 'USD', 'SGD', 'EUR', 'AUD'];

interface GuestLineItem {
  id: string;
  description: string;
  quantity: string;
  unit: string;
  unitPriceMajor: string;
}

interface GuestCustomTax {
  id: string;
  name: string;
  rate: number;
  is_withholding: boolean;
  enabled: boolean;
}

interface GuestInvoiceDraft {
  // Business / Sender
  businessName: string;
  businessLegalName: string;
  businessEmail: string;
  businessPhone: string;
  businessAddress: string;
  businessNpwp: string;
  bankName: string;
  bankAccountName: string;
  bankAccountNumber: string;
  // Client / Billed to
  clientName: string;
  clientCompany: string;
  clientEmail: string;
  clientPhone: string;
  clientAddress: string;
  clientNpwp: string;
  // Invoice details
  invoiceNumber: string;
  issueDate: string;
  dueDate: string;
  dueDateTouched: boolean;
  currency: CurrencyCode;
  docLocale: Locale;
  // Line items
  items: GuestLineItem[];
  // Discount & Taxes
  discountType: DiscountType;
  discountInput: string;
  ppnEnabled: boolean;
  ppnRate: string;
  pph23Enabled: boolean;
  pph23Rate: string;
  customTaxes: GuestCustomTax[];
  // Notes & Terms
  notes: string;
  terms: string;
}

interface GuestInvoiceApiSuccess {
  ok: true;
  id: string;
  public_token: string;
  public_url: string;
  pdf_url: string;
  persisted?: 'supabase' | 'memory';
  invoice?: InvoiceWithRelations;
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

function makeEmptyLineItem(): GuestLineItem {
  return {
    id: `guest-row-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    description: '',
    quantity: '1',
    unit: '',
    unitPriceMajor: '',
  };
}

function makeDefaultDraft(locale: Locale): GuestInvoiceDraft {
  const today = getTodayJakarta();
  const year = today.slice(0, 4);
  return {
    businessName: '',
    businessLegalName: '',
    businessEmail: '',
    businessPhone: '',
    businessAddress: '',
    businessNpwp: '',
    bankName: '',
    bankAccountName: '',
    bankAccountNumber: '',
    clientName: '',
    clientCompany: '',
    clientEmail: '',
    clientPhone: '',
    clientAddress: '',
    clientNpwp: '',
    invoiceNumber: `INV-${year}-0001`,
    issueDate: today,
    dueDate: addDaysYmd(today, 14),
    dueDateTouched: false,
    currency: 'IDR',
    docLocale: locale,
    items: [
      {
        id: 'guest-row-initial',
        description: '',
        quantity: '1',
        unit: '',
        unitPriceMajor: '',
      },
    ],
    discountType: 'none',
    discountInput: '',
    ppnEnabled: false,
    ppnRate: '11',
    pph23Enabled: false,
    pph23Rate: '2',
    customTaxes: [],
    notes: '',
    terms:
      locale === 'id'
        ? 'Pembayaran jatuh tempo dalam 14 hari melalui transfer bank.'
        : 'Payment is due within 14 days via bank transfer.',
  };
}

function makeSampleDraft(locale: Locale): GuestInvoiceDraft {
  const today = getTodayJakarta();
  const year = today.slice(0, 4);
  if (locale === 'id') {
    return {
      businessName: 'Studio Karsa Desain',
      businessLegalName: 'CV Karsa Kreatif Nusantara',
      businessEmail: 'halo@studiokarsa.id',
      businessPhone: '+62 812-3456-7890',
      businessAddress: 'Jl. Kemang Raya No. 18, Jakarta Selatan 12730',
      businessNpwp: '01.234.567.8-012.000',
      bankName: 'BCA',
      bankAccountName: 'CV Karsa Kreatif Nusantara',
      bankAccountNumber: '5270881920',
      clientName: 'Budi Santoso',
      clientCompany: 'PT Nusantara Digital Bersama',
      clientEmail: 'finance@nusantaradigital.co.id',
      clientPhone: '+62 811-9876-5432',
      clientAddress: 'Menara Sudirman Lt. 12, Jl. Jend. Sudirman Kav. 60, Jakarta',
      clientNpwp: '02.345.678.9-054.000',
      invoiceNumber: `INV-${year}-0048`,
      issueDate: today,
      dueDate: addDaysYmd(today, 14),
      dueDateTouched: true,
      currency: 'IDR',
      docLocale: 'id',
      items: [
        {
          id: 'sample-1',
          description: 'Desain Identitas Visual & Panduan Merek',
          quantity: '1',
          unit: 'proyek',
          unitPriceMajor: '12000000',
        },
        {
          id: 'sample-2',
          description: 'Desain Halaman Landing Responsif (Desktop & Mobile)',
          quantity: '3',
          unit: 'halaman',
          unitPriceMajor: '1500000',
        },
      ],
      discountType: 'percent',
      discountInput: '10',
      ppnEnabled: true,
      ppnRate: '11',
      pph23Enabled: true,
      pph23Rate: '2',
      customTaxes: [],
      notes: 'Terima kasih atas kepercayaan dan kerja samanya.',
      terms: 'Pembayaran maksimal 14 hari kalender sejak tanggal terbit invoice.',
    };
  }

  return {
    businessName: 'Karsa Design Studio',
    businessLegalName: 'CV Karsa Kreatif Nusantara',
    businessEmail: 'hello@karsastudio.id',
    businessPhone: '+62 812-3456-7890',
    businessAddress: 'Jl. Kemang Raya No. 18, South Jakarta 12730',
    businessNpwp: '01.234.567.8-012.000',
    bankName: 'BCA',
    bankAccountName: 'CV Karsa Kreatif Nusantara',
    bankAccountNumber: '5270881920',
    clientName: 'Budi Santoso',
    clientCompany: 'PT Nusantara Digital Bersama',
    clientEmail: 'finance@nusantaradigital.co.id',
    clientPhone: '+62 811-9876-5432',
    clientAddress: 'Menara Sudirman 12F, Jl. Jend. Sudirman Kav. 60, Jakarta',
    clientNpwp: '02.345.678.9-054.000',
    invoiceNumber: `INV-${year}-0048`,
    issueDate: today,
    dueDate: addDaysYmd(today, 14),
    dueDateTouched: true,
    currency: 'IDR',
    docLocale: 'en',
    items: [
      {
        id: 'sample-1',
        description: 'Brand Identity & Visual Guidelines',
        quantity: '1',
        unit: 'project',
        unitPriceMajor: '12000000',
      },
      {
        id: 'sample-2',
        description: 'Responsive Landing Page Design (Desktop & Mobile)',
        quantity: '3',
        unit: 'pages',
        unitPriceMajor: '1500000',
      },
    ],
    discountType: 'percent',
    discountInput: '10',
    ppnEnabled: true,
    ppnRate: '11',
    pph23Enabled: true,
    pph23Rate: '2',
    customTaxes: [],
    notes: 'Thank you for your business and partnership.',
    terms: 'Payment is due within 14 calendar days from the issue date.',
  };
}

function cleanOptional(value: string): string | null {
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function isValidEmailFormat(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

const COPY: Record<
  Locale,
  {
    badge: string;
    heading: string;
    subheading: string;
    sampleData: string;
    sampleApplied: string;
    resetForm: string;
    resetDone: string;
    editTab: string;
    previewTab: string;
    livePreview: string;
    quickPrint: string;
    // Sections
    senderTitle: string;
    senderSubtitle: string;
    businessName: string;
    businessNamePlaceholder: string;
    legalName: string;
    legalNamePlaceholder: string;
    businessEmail: string;
    phone: string;
    address: string;
    npwp: string;
    bankSectionTitle: string;
    bankName: string;
    bankNamePlaceholder: string;
    bankAccountName: string;
    bankAccountNumber: string;
    clientTitle: string;
    clientSubtitle: string;
    clientName: string;
    clientNamePlaceholder: string;
    clientCompany: string;
    clientCompanyPlaceholder: string;
    clientEmail: string;
    detailsTitle: string;
    invoiceNumber: string;
    issueDate: string;
    dueDate: string;
    currency: string;
    docLanguage: string;
    lineItemsTitle: string;
    itemCountSingular: string;
    itemCountPlural: string;
    description: string;
    descriptionPlaceholder: string;
    qty: string;
    unit: string;
    unitPlaceholder: string;
    unitPrice: string;
    amount: string;
    addLine: string;
    moveUp: string;
    moveDown: string;
    removeLine: string;
    adjustmentsTitle: string;
    discount: string;
    discountNone: string;
    discountPercent: string;
    discountFixed: string;
    discountPercentLabel: string;
    discountFixedLabel: string;
    taxesLabel: string;
    withholdingBadge: string;
    addCustomTax: string;
    customTaxName: string;
    customTaxNamePlaceholder: string;
    customTaxRate: string;
    customTaxWithholding: string;
    customTaxAddBtn: string;
    customTaxCancelBtn: string;
    removeTax: string;
    notesTermsTitle: string;
    notes: string;
    notesPlaceholder: string;
    terms: string;
    termsPlaceholder: string;
    // Consent & submit
    consentPrefix: string;
    consentTerms: string;
    consentAnd: string;
    consentPrivacy: string;
    consentSuffix: string;
    finalizeBtn: string;
    finalizingBtn: string;
    noAccountHint: string;
    // Validation
    errBusinessName: string;
    errBusinessEmail: string;
    errBankIncomplete: string;
    errClientName: string;
    errClientEmail: string;
    errInvoiceNumber: string;
    errDatesRequired: string;
    errDueDateOrder: string;
    errNoLineItems: string;
    errAgeConsent: string;
    errCustomTax: string;
    errSubmitGeneric: string;
    // Success Modal & Saved Bar
    modalTitle: string;
    modalDescription: string;
    savedBannerTitle: string;
    savedBannerSubtitle: string;
    openModalBtn: string;
    invoiceLabel: string;
    clientLabel: string;
    totalLabel: string;
    printPreviewBtn: string;
    downloadPdfBtn: string;
    downloadingPdfBtn: string;
    copyLinkBtn: string;
    copiedLinkBtn: string;
    whatsappBtn: string;
    viewPublicBtn: string;
    offerTitle: string;
    offerBody: string;
    offerPrimaryCta: string;
    offerSecondaryCta: string;
    toastCreatedTitle: string;
    toastCreatedDesc: string;
    toastCopied: string;
    toastPdfError: string;
    toastPdfFallback: string;
  }
> = {
  en: {
    badge: 'Free instant generator · No signup required',
    heading: 'Create an invoice in seconds.',
    subheading:
      'Fill in your details, preview the A4 editorial layout live, and download PDF or share a link immediately.',
    sampleData: 'Sample data',
    sampleApplied: 'Sample invoice filled in',
    resetForm: 'Reset form',
    resetDone: 'Form reset to defaults',
    editTab: 'Edit',
    previewTab: 'Preview',
    livePreview: 'Live A4 preview',
    quickPrint: 'Print preview',
    senderTitle: 'Your business',
    senderSubtitle: 'Appears at the top of the invoice.',
    businessName: 'Business name *',
    businessNamePlaceholder: 'e.g. Karsa Design Studio',
    legalName: 'Legal entity name',
    legalNamePlaceholder: 'e.g. CV Karsa Kreatif',
    businessEmail: 'Business email',
    phone: 'Phone / WhatsApp',
    address: 'Address',
    npwp: 'NPWP / Tax ID',
    bankSectionTitle: 'Bank transfer details (optional)',
    bankName: 'Bank name',
    bankNamePlaceholder: 'e.g. BCA, Mandiri, BNI',
    bankAccountName: 'Account holder name',
    bankAccountNumber: 'Account number',
    clientTitle: 'Billed to (Client)',
    clientSubtitle: 'Who is receiving this invoice?',
    clientName: 'Contact name *',
    clientNamePlaceholder: 'e.g. Budi Santoso',
    clientCompany: 'Company',
    clientCompanyPlaceholder: 'e.g. PT Nusantara Digital',
    clientEmail: 'Client email',
    detailsTitle: 'Invoice details',
    invoiceNumber: 'Invoice number *',
    issueDate: 'Issue date *',
    dueDate: 'Due date *',
    currency: 'Currency',
    docLanguage: 'Document language',
    lineItemsTitle: 'Line items',
    itemCountSingular: 'item',
    itemCountPlural: 'items',
    description: 'Description',
    descriptionPlaceholder: 'Service or item description',
    qty: 'Qty',
    unit: 'Unit',
    unitPlaceholder: 'pcs / hrs',
    unitPrice: 'Unit price',
    amount: 'Amount',
    addLine: 'Add line item',
    moveUp: 'Move item up',
    moveDown: 'Move item down',
    removeLine: 'Remove line item',
    adjustmentsTitle: 'Discount & taxes',
    discount: 'Discount',
    discountNone: 'No discount',
    discountPercent: 'Percentage (%)',
    discountFixed: 'Fixed amount',
    discountPercentLabel: 'Percentage (%)',
    discountFixedLabel: 'Discount amount',
    taxesLabel: 'Taxes',
    withholdingBadge: 'withholding',
    addCustomTax: 'Add custom tax',
    customTaxName: 'Tax name',
    customTaxNamePlaceholder: 'e.g. PB1, GST, PPh 21',
    customTaxRate: 'Rate (%)',
    customTaxWithholding: 'Withholding tax (deducts from total)',
    customTaxAddBtn: 'Add tax',
    customTaxCancelBtn: 'Cancel',
    removeTax: 'Remove custom tax',
    notesTermsTitle: 'Notes & payment terms',
    notes: 'Notes',
    notesPlaceholder: 'Thank you for your business.',
    terms: 'Payment terms',
    termsPlaceholder: 'Payment is due within 14 days via bank transfer.',
    consentPrefix:
      'I confirm I am at least 18 years old (or have parental/guardian consent) and agree to Tagihin\u2019s ',
    consentTerms: 'Terms of Service',
    consentAnd: ' and ',
    consentPrivacy: 'Privacy Policy',
    consentSuffix: '.',
    finalizeBtn: 'Generate invoice & shareable link',
    finalizingBtn: 'Generating invoice…',
    noAccountHint: 'Your progress is kept locally if you switch language or theme.',
    errBusinessName: 'Enter your business or sender name.',
    errBusinessEmail: 'Enter a valid business email address.',
    errBankIncomplete:
      'Enter both bank name and account number to include bank transfer details.',
    errClientName: 'Enter your client\u2019s contact name.',
    errClientEmail: 'Enter a valid client email address.',
    errInvoiceNumber: 'Enter an invoice number.',
    errDatesRequired: 'Issue date and due date are required.',
    errDueDateOrder: 'Due date must be on or after the issue date.',
    errNoLineItems: 'Add at least one line item with a description.',
    errAgeConsent:
      'Please confirm the 18+ age requirement and agree to the Terms of Service & Privacy Policy.',
    errCustomTax: 'Enter a tax name and valid rate between 0 and 100%.',
    errSubmitGeneric: 'Could not generate invoice. Please check your details and try again.',
    modalTitle: 'Your invoice is ready!',
    modalDescription:
      'Download the A4 PDF, print it cleanly, or share the live link with your client.',
    savedBannerTitle: 'Invoice generated and ready to share',
    savedBannerSubtitle:
      'Keep your link, download PDF, or save it permanently to a free Tagihin account.',
    openModalBtn: 'Share & save options',
    invoiceLabel: 'Invoice',
    clientLabel: 'Client',
    totalLabel: 'Amount due',
    printPreviewBtn: 'Preview & Print PDF',
    downloadPdfBtn: 'Download .pdf',
    downloadingPdfBtn: 'Downloading…',
    copyLinkBtn: 'Copy shareable link',
    copiedLinkBtn: 'Link copied',
    whatsappBtn: 'Share via WhatsApp',
    viewPublicBtn: 'Open public link',
    offerTitle: 'Save this invoice to your dashboard',
    offerBody:
      'Without an account, this invoice won\u2019t be saved to your dashboard history. Create a free Tagihin account to save this invoice to your dashboard, auto-save client details, and unlock QRIS / Virtual Account payments.',
    offerPrimaryCta: 'Create free account & save to dashboard',
    offerSecondaryCta: 'Continue without account',
    toastCreatedTitle: 'Invoice ready to share',
    toastCreatedDesc: 'You can now download the PDF or share the link.',
    toastCopied: 'Shareable link copied to clipboard',
    toastPdfError: 'Could not download PDF file',
    toastPdfFallback: 'Use Preview & Print PDF to save a crisp A4 PDF.',
  },
  id: {
    badge: 'Generator instan gratis · Tanpa perlu daftar',
    heading: 'Buat invoice rapi dalam hitungan detik.',
    subheading:
      'Lengkapi detail tagihan, lihat pratinjau A4 secara langsung, lalu unduh PDF atau bagikan tautannya.',
    sampleData: 'Isi contoh',
    sampleApplied: 'Data contoh berhasil diisi',
    resetForm: 'Reset formulir',
    resetDone: 'Formulir dikembalikan ke awal',
    editTab: 'Edit',
    previewTab: 'Pratinjau',
    livePreview: 'Pratinjau A4 langsung',
    quickPrint: 'Cetak pratinjau',
    senderTitle: 'Profil pengirim / bisnis',
    senderSubtitle: 'Ditampilkan di bagian atas invoice.',
    businessName: 'Nama bisnis / pengirim *',
    businessNamePlaceholder: 'mis. Studio Karsa Desain',
    legalName: 'Nama badan usaha',
    legalNamePlaceholder: 'mis. CV Karsa Kreatif Nusantara',
    businessEmail: 'Email bisnis',
    phone: 'Telepon / WhatsApp',
    address: 'Alamat',
    npwp: 'NPWP',
    bankSectionTitle: 'Detail transfer bank (opsional)',
    bankName: 'Nama bank',
    bankNamePlaceholder: 'mis. BCA, Mandiri, BNI',
    bankAccountName: 'Atas nama rekening',
    bankAccountNumber: 'Nomor rekening',
    clientTitle: 'Ditagihkan kepada (Klien)',
    clientSubtitle: 'Penerima invoice ini.',
    clientName: 'Nama kontak *',
    clientNamePlaceholder: 'mis. Budi Santoso',
    clientCompany: 'Perusahaan',
    clientCompanyPlaceholder: 'mis. PT Nusantara Digital',
    clientEmail: 'Email klien',
    detailsTitle: 'Detail invoice',
    invoiceNumber: 'Nomor invoice *',
    issueDate: 'Tanggal terbit *',
    dueDate: 'Jatuh tempo *',
    currency: 'Mata uang',
    docLanguage: 'Bahasa dokumen',
    lineItemsTitle: 'Rincian item & jasa',
    itemCountSingular: 'item',
    itemCountPlural: 'item',
    description: 'Deskripsi',
    descriptionPlaceholder: 'Deskripsi jasa atau produk',
    qty: 'Jml',
    unit: 'Satuan',
    unitPlaceholder: 'pcs / jam',
    unitPrice: 'Harga satuan',
    amount: 'Jumlah',
    addLine: 'Tambah baris item',
    moveUp: 'Pindah ke atas',
    moveDown: 'Pindah ke bawah',
    removeLine: 'Hapus item',
    adjustmentsTitle: 'Diskon & pajak',
    discount: 'Diskon',
    discountNone: 'Tanpa diskon',
    discountPercent: 'Persentase (%)',
    discountFixed: 'Nominal tetap',
    discountPercentLabel: 'Persentase (%)',
    discountFixedLabel: 'Nominal diskon',
    taxesLabel: 'Pajak',
    withholdingBadge: 'pemotongan',
    addCustomTax: 'Tambah pajak kustom',
    customTaxName: 'Nama pajak',
    customTaxNamePlaceholder: 'mis. PB1, PPh 21, GST',
    customTaxRate: 'Tarif (%)',
    customTaxWithholding: 'Pajak pemotongan (mengurangi total)',
    customTaxAddBtn: 'Tambahkan',
    customTaxCancelBtn: 'Batal',
    removeTax: 'Hapus pajak kustom',
    notesTermsTitle: 'Catatan & ketentuan pembayaran',
    notes: 'Catatan',
    notesPlaceholder: 'Terima kasih atas kerja samanya.',
    terms: 'Ketentuan pembayaran',
    termsPlaceholder: 'Pembayaran jatuh tempo dalam 14 hari melalui transfer bank.',
    consentPrefix:
      'Saya berusia minimal 18 tahun (atau memiliki persetujuan orang tua/wali) dan menyetujui ',
    consentTerms: 'Syarat & Ketentuan',
    consentAnd: ' serta ',
    consentPrivacy: 'Kebijakan Privasi',
    consentSuffix: ' Tagihin.',
    finalizeBtn: 'Buat invoice & tautan bagikan',
    finalizingBtn: 'Membuat invoice…',
    noAccountHint:
      'Isianmu tersimpan sementara saat berpindah bahasa atau mode gelap/terang.',
    errBusinessName: 'Masukkan nama bisnis atau pengirim.',
    errBusinessEmail: 'Format email bisnis tidak valid.',
    errBankIncomplete:
      'Lengkapi nama bank dan nomor rekening untuk menampilkan detail transfer bank.',
    errClientName: 'Masukkan nama kontak klien.',
    errClientEmail: 'Format email klien tidak valid.',
    errInvoiceNumber: 'Masukkan nomor invoice.',
    errDatesRequired: 'Tanggal terbit dan tanggal jatuh tempo wajib diisi.',
    errDueDateOrder: 'Tanggal jatuh tempo tidak boleh sebelum tanggal terbit.',
    errNoLineItems: 'Tambahkan minimal satu baris item dengan deskripsi.',
    errAgeConsent:
      'Mohon konfirmasi usia minimal 18 tahun serta persetujuan Syarat & Ketentuan dan Kebijakan Privasi.',
    errCustomTax: 'Masukkan nama pajak dan tarif antara 0 hingga 100%.',
    errSubmitGeneric:
      'Gagal membuat invoice. Periksa kembali isianmu lalu coba lagi.',
    modalTitle: 'Invoice siap dibagikan!',
    modalDescription:
      'Unduh PDF A4, cetak rapi, atau bagikan tautan langsung ke klienmu.',
    savedBannerTitle: 'Invoice berhasil dibuat & siap dibagikan',
    savedBannerSubtitle:
      'Salin tautan, unduh PDF, atau simpan permanen ke akun Tagihin gratis.',
    openModalBtn: 'Opsi bagikan & simpan',
    invoiceLabel: 'Invoice',
    clientLabel: 'Klien',
    totalLabel: 'Total tagihan',
    printPreviewBtn: 'Pratinjau & Cetak PDF',
    downloadPdfBtn: 'Unduh .pdf',
    downloadingPdfBtn: 'Mengunduh…',
    copyLinkBtn: 'Salin tautan',
    copiedLinkBtn: 'Tautan tersalin',
    whatsappBtn: 'Bagikan via WhatsApp',
    viewPublicBtn: 'Buka tautan publik',
    offerTitle: 'Simpan invoice ini ke dashboard kamu',
    offerBody:
      'Tanpa akun, invoice ini tidak akan tersimpan di riwayat dashboard kamu. Buat akun Tagihin gratis untuk menyimpan invoice ini ke dashboard, menyimpan data klien otomatis, dan mengaktifkan pembayaran QRIS / Virtual Account.',
    offerPrimaryCta: 'Buat akun gratis & simpan ke dashboard',
    offerSecondaryCta: 'Lanjutkan tanpa akun',
    toastCreatedTitle: 'Invoice siap dibagikan',
    toastCreatedDesc: 'Kamu bisa langsung mengunduh PDF atau membagikan tautannya.',
    toastCopied: 'Tautan invoice tersalin ke clipboard',
    toastPdfError: 'Gagal mengunduh berkas PDF',
    toastPdfFallback: 'Gunakan Pratinjau & Cetak PDF untuk menyimpan PDF A4.',
  },
};

export function GuestInvoiceBuilder() {
  const rawLocale = useLocale();
  const locale: Locale = rawLocale === 'id' ? 'id' : 'en';
  const copy = COPY[locale];
  const router = useRouter();
  const { toast } = useToast();

  const defaultDraft = React.useMemo(() => makeDefaultDraft(locale), [locale]);
  const [draft, setDraft, clearDraft] = useFormDraft<GuestInvoiceDraft>(
    'guest-invoice',
    defaultDraft,
  );

  const [mobileView, setMobileView] = React.useState<'edit' | 'preview'>('edit');
  const [ageConfirmed, setAgeConfirmed] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);

  // Custom tax mini-form state
  const [addingTax, setAddingTax] = React.useState(false);
  const [newTaxName, setNewTaxName] = React.useState('');
  const [newTaxRate, setNewTaxRate] = React.useState('');
  const [newTaxWithholding, setNewTaxWithholding] = React.useState(false);
  const [taxError, setTaxError] = React.useState<string | null>(null);

  // Saved result & modal state
  const [savedResult, setSavedResult] =
    React.useState<GuestInvoiceApiSuccess | null>(null);
  const [successModalOpen, setSuccessModalOpen] = React.useState(false);
  const [copiedLink, setCopiedLink] = React.useState(false);
  const [downloadingPdf, setDownloadingPdf] = React.useState(false);

  const errorBannerRef = React.useRef<HTMLDivElement | null>(null);

  const updateField = React.useCallback(
    <K extends keyof GuestInvoiceDraft>(
      key: K,
      value: GuestInvoiceDraft[K],
    ) => {
      setDraft((prev) => ({ ...prev, [key]: value }));
    },
    [setDraft],
  );

  const clampRate = (raw: string | number | undefined, fallback: number) => {
    const n = Number(raw);
    if (!Number.isFinite(n)) return fallback;
    return Math.min(100, Math.max(0, Math.round(n * 1000) / 1000));
  };

  const effectivePpnRate = clampRate(draft.ppnRate ?? '11', 11);
  const effectivePph23Rate = clampRate(draft.pph23Rate ?? '2', 2);

  // Active taxes list combining PPN, PPh 23, and enabled custom taxes (all with editable rates)
  const activeTaxes = React.useMemo(() => {
    const list: Array<{
      id: string;
      name: string;
      rate: number;
      is_withholding: boolean;
    }> = [];
    if (draft.ppnEnabled) {
      list.push({
        id: 'preset-ppn',
        name: `PPN ${effectivePpnRate}%`,
        rate: effectivePpnRate,
        is_withholding: false,
      });
    }
    if (draft.pph23Enabled) {
      list.push({
        id: 'preset-pph-23',
        name: 'PPh 23',
        rate: effectivePph23Rate,
        is_withholding: true,
      });
    }
    for (const tx of draft.customTaxes) {
      if (tx.enabled) {
        list.push({
          id: tx.id,
          name: tx.name,
          rate: clampRate(tx.rate, 0),
          is_withholding: tx.is_withholding,
        });
      }
    }
    return list;
  }, [
    draft.customTaxes,
    draft.pph23Enabled,
    draft.ppnEnabled,
    effectivePph23Rate,
    effectivePpnRate,
  ]);

  const discountValueNormalized = React.useMemo(() => {
    const raw = Number(draft.discountInput);
    if (!Number.isFinite(raw) || raw <= 0 || draft.discountType === 'none') {
      return 0;
    }
    if (draft.discountType === 'percent') {
      return Math.min(100000, Math.round(raw * 1000));
    }
    return toMinorUnits(raw, draft.currency);
  }, [draft.currency, draft.discountInput, draft.discountType]);

  const parsedItems = React.useMemo(
    () =>
      draft.items.map((row) => {
        const qtyNum = Number(row.quantity);
        const safeQty = Number.isFinite(qtyNum) && qtyNum > 0 ? qtyNum : 0;
        const priceNum = Number(row.unitPriceMajor);
        const safeMinorPrice =
          Number.isFinite(priceNum) && priceNum >= 0
            ? toMinorUnits(priceNum, draft.currency)
            : 0;
        return {
          ...row,
          safeQty,
          safeMinorPrice,
        };
      }),
    [draft.currency, draft.items],
  );

  const totals = React.useMemo(
    () =>
      calculateInvoiceTotals({
        items: parsedItems.map((it) => ({
          quantity: it.safeQty,
          unit_price: it.safeMinorPrice,
        })),
        discount_type: draft.discountType,
        discount_value: discountValueNormalized,
        taxes: activeTaxes.map((tx) => ({
          rate: tx.rate,
          is_withholding: tx.is_withholding,
        })),
        amount_paid: 0,
      }),
    [activeTaxes, discountValueNormalized, draft.discountType, parsedItems],
  );

  const bankSnapshot = React.useMemo(() => {
    const bankName = draft.bankName.trim();
    const accountNumber = draft.bankAccountNumber.trim();
    const accountName =
      draft.bankAccountName.trim() || draft.businessName.trim();
    if (!bankName || !accountNumber) return null;
    return {
      bank_name: bankName,
      account_name: accountName || bankName,
      account_number: accountNumber,
    };
  }, [
    draft.bankAccountName,
    draft.bankAccountNumber,
    draft.bankName,
    draft.businessName,
  ]);

  const documentData = React.useMemo<InvoiceDocumentData>(() => {
    const previewBusinessName =
      draft.businessName.trim() ||
      (draft.docLocale === 'id' ? 'Nama Bisnis Anda' : 'Your Business Name');

    return {
      number: draft.invoiceNumber.trim() || 'INV-0001',
      status: savedResult ? 'sent' : 'draft',
      issue_date: draft.issueDate,
      due_date: draft.dueDate,
      currency: draft.currency,
      locale: draft.docLocale,
      discount_type: draft.discountType,
      discount_value: discountValueNormalized,
      subtotal: totals.subtotal,
      discount_total: totals.discount_total,
      tax_total: totals.tax_total,
      total: totals.total,
      amount_paid: 0,
      amount_due: totals.amount_due,
      notes: cleanOptional(draft.notes),
      terms: cleanOptional(draft.terms),
      public_token: savedResult?.public_token ?? null,
      business: {
        name: previewBusinessName,
        legal_name: cleanOptional(draft.businessLegalName),
        email: cleanOptional(draft.businessEmail),
        phone: cleanOptional(draft.businessPhone),
        address: cleanOptional(draft.businessAddress),
        npwp: cleanOptional(draft.businessNpwp),
        logo_path: null,
        bank: bankSnapshot,
      },
      client: {
        name: draft.clientName.trim(),
        company: cleanOptional(draft.clientCompany),
        email: cleanOptional(draft.clientEmail),
        phone: cleanOptional(draft.clientPhone),
        address: cleanOptional(draft.clientAddress),
        npwp: cleanOptional(draft.clientNpwp),
      },
      items: parsedItems
        .map((it, idx) => ({
          id: it.id,
          description: it.description,
          quantity: it.safeQty,
          unit: cleanOptional(it.unit),
          unit_price: it.safeMinorPrice,
          amount: totals.item_amounts[idx] ?? 0,
          hasContent: Boolean(it.description.trim() || it.safeMinorPrice > 0),
        }))
        .filter((it) => it.hasContent),
      taxes: activeTaxes.map((tx, idx) => ({
        id: tx.id,
        name: tx.name,
        rate: tx.rate,
        is_withholding: tx.is_withholding,
        amount: totals.tax_amounts[idx] ?? 0,
      })),
    };
  }, [
    activeTaxes,
    bankSnapshot,
    discountValueNormalized,
    draft,
    parsedItems,
    savedResult,
    totals,
  ]);

  function handleIssueDateChange(nextIssue: string) {
    setDraft((prev) => ({
      ...prev,
      issueDate: nextIssue,
      dueDate:
        !prev.dueDateTouched && nextIssue
          ? addDaysYmd(nextIssue, 14)
          : prev.dueDate,
    }));
  }

  function handleLineChange(id: string, patch: Partial<GuestLineItem>) {
    setDraft((prev) => ({
      ...prev,
      items: prev.items.map((row) =>
        row.id === id ? { ...row, ...patch } : row,
      ),
    }));
  }

  function handleAddLine() {
    if (draft.items.length >= 50) return;
    setDraft((prev) => ({
      ...prev,
      items: [...prev.items, makeEmptyLineItem()],
    }));
  }

  function handleRemoveLine(id: string) {
    setDraft((prev) => ({
      ...prev,
      items:
        prev.items.length > 1
          ? prev.items.filter((row) => row.id !== id)
          : prev.items,
    }));
  }

  function handleMoveLine(index: number, direction: -1 | 1) {
    setDraft((prev) => {
      const target = index + direction;
      if (target < 0 || target >= prev.items.length) return prev;
      const next = [...prev.items];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return { ...prev, items: next };
    });
  }

  function handleAddCustomTax() {
    const trimmedName = newTaxName.trim();
    const rateNum = Number(newTaxRate);
    if (
      !trimmedName ||
      !Number.isFinite(rateNum) ||
      rateNum < 0 ||
      rateNum > 100
    ) {
      setTaxError(copy.errCustomTax);
      return;
    }
    if (activeTaxes.length >= 10) {
      setTaxError('Maximum 10 taxes per invoice.');
      return;
    }
    const created: GuestCustomTax = {
      id: `custom-tax-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: trimmedName.slice(0, 60),
      rate: rateNum,
      is_withholding: newTaxWithholding,
      enabled: true,
    };
    setDraft((prev) => ({
      ...prev,
      customTaxes: [...prev.customTaxes, created],
    }));
    setNewTaxName('');
    setNewTaxRate('');
    setNewTaxWithholding(false);
    setTaxError(null);
    setAddingTax(false);
  }

  function toggleCustomTax(id: string) {
    setDraft((prev) => ({
      ...prev,
      customTaxes: prev.customTaxes.map((tx) =>
        tx.id === id ? { ...tx, enabled: !tx.enabled } : tx,
      ),
    }));
  }

  function removeCustomTax(id: string) {
    setDraft((prev) => ({
      ...prev,
      customTaxes: prev.customTaxes.filter((tx) => tx.id !== id),
    }));
  }

  function updateCustomTaxRate(id: string, nextRate: string) {
    const num = Number(nextRate);
    const safeRate = Number.isFinite(num)
      ? Math.min(100, Math.max(0, Math.round(num * 1000) / 1000))
      : 0;
    setDraft((prev) => ({
      ...prev,
      customTaxes: prev.customTaxes.map((tx) =>
        tx.id === id ? { ...tx, rate: safeRate, enabled: true } : tx,
      ),
    }));
  }

  function handleFillSample() {
    setDraft(makeSampleDraft(locale));
    setSavedResult(null);
    setError(null);
    toast({ variant: 'success', title: copy.sampleApplied });
  }

  function handleResetForm() {
    clearDraft();
    setDraft(makeDefaultDraft(locale));
    setAgeConfirmed(false);
    setSavedResult(null);
    setError(null);
    setAddingTax(false);
    toast({ variant: 'default', title: copy.resetDone });
  }

  function validateForm(): string | null {
    if (!draft.businessName.trim()) return copy.errBusinessName;
    if (
      draft.businessEmail.trim() &&
      !isValidEmailFormat(draft.businessEmail.trim())
    ) {
      return copy.errBusinessEmail;
    }
    const hasAnyBankField = Boolean(
      draft.bankName.trim() ||
        draft.bankAccountName.trim() ||
        draft.bankAccountNumber.trim(),
    );
    if (
      hasAnyBankField &&
      (!draft.bankName.trim() || !draft.bankAccountNumber.trim())
    ) {
      return copy.errBankIncomplete;
    }
    if (!draft.clientName.trim()) return copy.errClientName;
    if (
      draft.clientEmail.trim() &&
      !isValidEmailFormat(draft.clientEmail.trim())
    ) {
      return copy.errClientEmail;
    }
    if (!draft.invoiceNumber.trim()) return copy.errInvoiceNumber;
    if (!draft.issueDate || !draft.dueDate) return copy.errDatesRequired;
    if (draft.dueDate < draft.issueDate) return copy.errDueDateOrder;
    const validItems = parsedItems.filter(
      (row) => row.description.trim().length > 0 && row.safeQty > 0,
    );
    if (validItems.length === 0) return copy.errNoLineItems;
    if (!ageConfirmed) return copy.errAgeConsent;
    return null;
  }

  async function handleFinalize(e?: React.FormEvent, throwOnError = false) {
    if (e) e.preventDefault();
    const validationErr = validateForm();
    if (validationErr) {
      setError(validationErr);
      toast({ variant: 'error', title: validationErr });
      requestAnimationFrame(() => {
        errorBannerRef.current?.scrollIntoView({
          behavior: 'smooth',
          block: 'center',
        });
      });
      if (throwOnError) throw new Error(validationErr);
      return;
    }

    setError(null);
    setSaving(true);

    try {
      const validItems = parsedItems
        .filter((row) => row.description.trim().length > 0 && row.safeQty > 0)
        .map((row) => ({
          description: row.description.trim().slice(0, 300),
          quantity: row.safeQty,
          unit: cleanOptional(row.unit),
          unit_price: row.safeMinorPrice,
        }));

      const payload = {
        number: draft.invoiceNumber.trim().slice(0, 40),
        issue_date: draft.issueDate,
        due_date: draft.dueDate,
        currency: draft.currency,
        locale: draft.docLocale,
        discount_type: draft.discountType,
        discount_value: discountValueNormalized,
        notes: cleanOptional(draft.notes),
        terms: cleanOptional(draft.terms),
        age_confirmed: true as const,
        business: {
          name: draft.businessName.trim().slice(0, 120),
          legal_name: cleanOptional(draft.businessLegalName),
          email: cleanOptional(draft.businessEmail),
          phone: cleanOptional(draft.businessPhone),
          address: cleanOptional(draft.businessAddress),
          npwp: cleanOptional(draft.businessNpwp),
          bank: bankSnapshot,
        },
        client: {
          name: draft.clientName.trim().slice(0, 120),
          company: cleanOptional(draft.clientCompany),
          email: cleanOptional(draft.clientEmail),
          phone: cleanOptional(draft.clientPhone),
          address: cleanOptional(draft.clientAddress),
          npwp: cleanOptional(draft.clientNpwp),
        },
        items: validItems,
        taxes: activeTaxes.map((tx) => ({
          name: tx.name,
          rate: tx.rate,
          is_withholding: tx.is_withholding,
        })),
      };

      const res = await fetch('/api/guest/invoices', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify(payload),
      });

      const body = (await res.json().catch(() => null)) as
        | GuestInvoiceApiSuccess
        | { error?: string; message?: string }
        | null;

      if (!res.ok || !body || !('ok' in body) || !body.ok) {
        const msg =
          (body && 'error' in body && body.error) ||
          (body && 'message' in body && body.message) ||
          copy.errSubmitGeneric;
        setError(msg);
        toast({ variant: 'error', title: msg });
        if (throwOnError) throw new Error(msg);
        return;
      }

      setSavedResult(body);
      setSuccessModalOpen(true);
      toast({
        variant: 'success',
        title: copy.toastCreatedTitle,
        description: copy.toastCreatedDesc,
      });
    } catch (err) {
      if (throwOnError && err instanceof Error && err.message) {
        throw err;
      }
      setError(copy.errSubmitGeneric);
      toast({ variant: 'error', title: copy.errSubmitGeneric });
      if (throwOnError) throw new Error(copy.errSubmitGeneric);
    } finally {
      setSaving(false);
    }
  }

  function buildPdfBaseName(): string {
    const num = (savedResult?.invoice?.number || draft.invoiceNumber || 'Invoice')
      .replace(/[^A-Za-z0-9-_]+/g, '-')
      .replace(/^-+|-+$/g, '');
    return `Invoice-${num || 'Tagihin'}`;
  }

  function handlePrintPreview(closeModalFirst = false) {
    const runPrint = () => {
      const prevTitle = document.title;
      document.title = buildPdfBaseName();
      const restore = () => {
        document.title = prevTitle;
        window.removeEventListener('afterprint', restore);
      };
      window.addEventListener('afterprint', restore);
      window.print();
      setTimeout(restore, 2000);
    };

    if (closeModalFirst) {
      setSuccessModalOpen(false);
      setTimeout(runPrint, 220);
    } else {
      runPrint();
    }
  }

  async function handleDownloadPdf() {
    if (!savedResult) return;
    setDownloadingPdf(true);
    try {
      const res = await fetch(savedResult.pdf_url, {
        credentials: 'same-origin',
      });
      const contentType = res.headers.get('content-type') || '';
      if (!res.ok || !contentType.includes('application/pdf')) {
        toast({
          variant: 'error',
          title: copy.toastPdfError,
          description: copy.toastPdfFallback,
        });
        return;
      }
      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = `${buildPdfBaseName()}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(blobUrl);
    } catch {
      toast({
        variant: 'error',
        title: copy.toastPdfError,
        description: copy.toastPdfFallback,
      });
    } finally {
      setDownloadingPdf(false);
    }
  }

  function getFullPublicUrl(): string {
    if (!savedResult) return '';
    if (
      savedResult.public_url.startsWith('http://') ||
      savedResult.public_url.startsWith('https://')
    ) {
      return savedResult.public_url;
    }
    const origin =
      typeof window !== 'undefined' ? window.location.origin : '';
    return `${origin}${savedResult.public_url}`;
  }

  async function handleCopyLink() {
    const url = getFullPublicUrl();
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      toast({ variant: 'success', title: copy.toastCopied });
      setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      // Fallback textarea copy
      const el = document.createElement('textarea');
      el.value = url;
      el.setAttribute('readonly', '');
      el.style.position = 'absolute';
      el.style.left = '-9999px';
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      el.remove();
      setCopiedLink(true);
      toast({ variant: 'success', title: copy.toastCopied });
      setTimeout(() => setCopiedLink(false), 2500);
    }
  }

  function getWhatsAppShareUrl(): string {
    const publicUrl = getFullPublicUrl();
    if (!savedResult || !publicUrl) return 'https://wa.me/';
    if (savedResult.invoice) {
      return buildWhatsAppInvoiceUrl(savedResult.invoice, publicUrl);
    }
    const docLocale = draft.docLocale;
    const recipient =
      draft.clientName.trim() ||
      draft.clientCompany.trim() ||
      (docLocale === 'id' ? 'Bapak/Ibu' : 'there');
    const sender = draft.businessName.trim() || 'Tagihin';
    const amount = formatMoney(totals.amount_due, draft.currency, docLocale);
    const msg =
      docLocale === 'id'
        ? `Halo ${recipient},\n\nBerikut invoice ${draft.invoiceNumber.trim()} dari ${sender} sebesar ${amount} (jatuh tempo ${draft.dueDate}).\n\nLihat & unduh invoice di sini:\n${publicUrl}\n\nTerima kasih.`
        : `Hi ${recipient},\n\nHere is invoice ${draft.invoiceNumber.trim()} from ${sender} for ${amount} (due ${draft.dueDate}).\n\nView & download the invoice here:\n${publicUrl}\n\nThank you.`;
    const phone = normalizeWhatsAppPhone(draft.clientPhone);
    const encoded = encodeURIComponent(msg);
    return phone
      ? `https://wa.me/${phone}?text=${encoded}`
      : `https://wa.me/?text=${encoded}`;
  }

  function handleCreateAccountAndClaim() {
    if (!savedResult) return;
    try {
      window.sessionStorage.setItem(PENDING_CLAIM_KEY, savedResult.public_token);
    } catch {
      // Query parameter fallback handles restricted storage
    }
    setSuccessModalOpen(false);
    router.push(`/login?claim=${encodeURIComponent(savedResult.public_token)}`);
  }

  const exponent = getCurrencyExponent(draft.currency);
  const summaryTotal = savedResult?.invoice
    ? formatMoney(
        savedResult.invoice.amount_due,
        savedResult.invoice.currency,
        savedResult.invoice.locale,
      )
    : formatMoney(totals.amount_due, draft.currency, draft.docLocale);
  const summaryNumber =
    savedResult?.invoice?.number || draft.invoiceNumber.trim();
  const summaryClient =
    savedResult?.invoice?.client_snapshot?.company ||
    savedResult?.invoice?.client_snapshot?.name ||
    draft.clientCompany.trim() ||
    draft.clientName.trim();

  return (
    <div className="mx-auto max-w-[1320px] px-4 pb-28 pt-8 sm:px-6 md:pt-12 lg:px-10 lg:pb-20">
      {/* Editorial Top Header */}
      <div className="steep-no-print flex flex-col gap-5 border-b border-[#ececec] pb-7 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-[680px]">
          <p className="text-[13px] font-[450] text-[#777b86]">{copy.badge}</p>
          <h1 className="font-serif-display mt-2 text-[34px] leading-[1.15] tracking-[-0.02em] text-[#17191c] sm:text-[44px]">
            {copy.heading}
          </h1>
          <p className="mt-2.5 text-[16px] leading-[1.5] text-[#777b86]">
            {copy.subheading}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            variant="subtle"
            size="sm"
            leftIcon={
              <Sparkles
                className="h-4 w-4"
                strokeWidth={1.6}
                aria-hidden="true"
              />
            }
            onClick={handleFillSample}
          >
            {copy.sampleData}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            leftIcon={
              <RotateCcw
                className="h-4 w-4"
                strokeWidth={1.6}
                aria-hidden="true"
              />
            }
            onClick={handleResetForm}
          >
            {copy.resetForm}
          </Button>
        </div>
      </div>

      {/* Persistent Saved Invoice Actions Bar (remains visible if user closes modal) */}
      {savedResult && (
        <div
          role="status"
          className="steep-no-print mt-6 rounded-[20px] border border-[#ececec] bg-[#f2f2f3] p-4 sm:p-5"
        >
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-start gap-3">
              <span
                aria-hidden="true"
                className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#17191c] text-white"
              >
                <Check className="h-4 w-4" strokeWidth={2} />
              </span>
              <div className="min-w-0">
                <p className="text-[15px] font-[500] text-[#17191c]">
                  {copy.savedBannerTitle} ·{' '}
                  <span className="tabular-nums">{summaryNumber}</span>
                </p>
                <p className="mt-0.5 text-[13px] text-[#777b86]">
                  {copy.savedBannerSubtitle}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="subtle"
                size="sm"
                leftIcon={
                  copiedLink ? (
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  )
                }
                onClick={handleCopyLink}
              >
                {copiedLink ? copy.copiedLinkBtn : copy.copyLinkBtn}
              </Button>
              <Button
                variant="subtle"
                size="sm"
                loading={downloadingPdf}
                leftIcon={
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                }
                onClick={handleDownloadPdf}
              >
                {downloadingPdf ? copy.downloadingPdfBtn : copy.downloadPdfBtn}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSuccessModalOpen(true)}
              >
                {copy.openModalBtn}
              </Button>
              <Button
                variant="primary"
                size="sm"
                leftIcon={
                  <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                }
                onClick={handleCreateAccountAndClaim}
              >
                {copy.offerPrimaryCta}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Edit / Preview Switcher */}
      <div className="steep-no-print mt-6 flex items-center justify-between gap-3 lg:hidden">
        <SegmentedTabs
          value={mobileView}
          onChange={setMobileView}
          items={[
            { value: 'edit', label: copy.editTab },
            { value: 'preview', label: copy.previewTab },
          ]}
        />
        <span className="text-[15px] font-[500] text-[#17191c] tabular-nums">
          {formatMoney(totals.amount_due, draft.currency, draft.docLocale)}
        </span>
      </div>

      {/* Main 55% / 45% Split-Screen Editorial Workspace */}
      <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,55fr)_minmax(0,45fr)] lg:items-start">
        {/* LEFT COLUMN (55%): Full Invoice Form */}
        <form
          onSubmit={handleFinalize}
          noValidate
          className={cn(
            'steep-no-print space-y-5',
            mobileView === 'preview' && 'hidden lg:block',
          )}
        >
          {error && (
            <div
              ref={errorBannerRef}
              role="alert"
              className="rounded-[16px] border-l-2 border-[#5d2a1a] bg-[#fbe1d1] px-4 py-3 text-[14px] leading-[1.45] text-[#5d2a1a]"
            >
              {error}
            </div>
          )}

          {/* 1. Sender / Business Details */}
          <Card variant="neutral" padding="md">
            <div className="flex items-start gap-2.5">
              <Building2
                className="mt-0.5 h-4 w-4 shrink-0 text-[#777b86]"
                strokeWidth={1.6}
                aria-hidden="true"
              />
              <div>
                <h2 className="text-[16px] font-[500] text-[#17191c]">
                  {copy.senderTitle}
                </h2>
                <p className="text-[13px] text-[#777b86]">
                  {copy.senderSubtitle}
                </p>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <Input
                label={copy.businessName}
                placeholder={copy.businessNamePlaceholder}
                required
                maxLength={120}
                value={draft.businessName}
                onChange={(e) => updateField('businessName', e.target.value)}
              />
              <Input
                label={copy.legalName}
                placeholder={copy.legalNamePlaceholder}
                maxLength={160}
                value={draft.businessLegalName}
                onChange={(e) =>
                  updateField('businessLegalName', e.target.value)
                }
              />
              <Input
                type="email"
                label={copy.businessEmail}
                placeholder="billing@studio.id"
                value={draft.businessEmail}
                onChange={(e) => updateField('businessEmail', e.target.value)}
              />
              <Input
                type="tel"
                label={copy.phone}
                placeholder="+62 812-3456-7890"
                value={draft.businessPhone}
                onChange={(e) => updateField('businessPhone', e.target.value)}
              />
              <Input
                label={copy.npwp}
                placeholder="01.234.567.8-012.000"
                containerClassName="sm:col-span-2"
                value={draft.businessNpwp}
                onChange={(e) => updateField('businessNpwp', e.target.value)}
              />
              <Textarea
                label={copy.address}
                rows={2}
                placeholder="Jl. Sudirman No. 1, Jakarta"
                containerClassName="sm:col-span-2"
                value={draft.businessAddress}
                onChange={(e) => updateField('businessAddress', e.target.value)}
              />
            </div>

            {/* Bank transfer sub-section */}
            <div className="mt-5 border-t border-[#ececec] pt-4">
              <div className="flex items-center gap-2 text-[14px] font-[480] text-[#17191c]">
                <Landmark
                  className="h-4 w-4 text-[#777b86]"
                  strokeWidth={1.6}
                  aria-hidden="true"
                />
                <span>{copy.bankSectionTitle}</span>
              </div>
              <div className="mt-3 grid grid-cols-1 gap-3.5 sm:grid-cols-3">
                <Input
                  label={copy.bankName}
                  placeholder={copy.bankNamePlaceholder}
                  value={draft.bankName}
                  onChange={(e) => updateField('bankName', e.target.value)}
                />
                <Input
                  label={copy.bankAccountName}
                  placeholder={copy.businessNamePlaceholder}
                  value={draft.bankAccountName}
                  onChange={(e) =>
                    updateField('bankAccountName', e.target.value)
                  }
                />
                <Input
                  label={copy.bankAccountNumber}
                  placeholder="1234567890"
                  className="tabular-nums"
                  value={draft.bankAccountNumber}
                  onChange={(e) =>
                    updateField('bankAccountNumber', e.target.value)
                  }
                />
              </div>
            </div>
          </Card>

          {/* 2. Client / Billed-To Details */}
          <Card variant="neutral" padding="md">
            <div>
              <h2 className="text-[16px] font-[500] text-[#17191c]">
                {copy.clientTitle}
              </h2>
              <p className="text-[13px] text-[#777b86]">
                {copy.clientSubtitle}
              </p>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <Input
                label={copy.clientName}
                placeholder={copy.clientNamePlaceholder}
                required
                maxLength={120}
                value={draft.clientName}
                onChange={(e) => updateField('clientName', e.target.value)}
              />
              <Input
                label={copy.clientCompany}
                placeholder={copy.clientCompanyPlaceholder}
                maxLength={160}
                value={draft.clientCompany}
                onChange={(e) => updateField('clientCompany', e.target.value)}
              />
              <Input
                type="email"
                label={copy.clientEmail}
                placeholder="finance@client.co.id"
                value={draft.clientEmail}
                onChange={(e) => updateField('clientEmail', e.target.value)}
              />
              <Input
                type="tel"
                label={copy.phone}
                placeholder="+62 811-0000-0000"
                value={draft.clientPhone}
                onChange={(e) => updateField('clientPhone', e.target.value)}
              />
              <Input
                label={copy.npwp}
                placeholder="02.345.678.9-054.000"
                containerClassName="sm:col-span-2"
                value={draft.clientNpwp}
                onChange={(e) => updateField('clientNpwp', e.target.value)}
              />
              <Textarea
                label={copy.address}
                rows={2}
                placeholder="Jl. Gatot Subroto Kav. 10, Jakarta"
                containerClassName="sm:col-span-2"
                value={draft.clientAddress}
                onChange={(e) => updateField('clientAddress', e.target.value)}
              />
            </div>
          </Card>

          {/* 3. Invoice Details */}
          <Card variant="neutral" padding="md">
            <h2 className="text-[16px] font-[500] text-[#17191c]">
              {copy.detailsTitle}
            </h2>

            <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <Input
                label={copy.invoiceNumber}
                placeholder="INV-2026-0001"
                required
                maxLength={40}
                className="tabular-nums"
                containerClassName="sm:col-span-2"
                value={draft.invoiceNumber}
                onChange={(e) => updateField('invoiceNumber', e.target.value)}
              />
              <Input
                type="date"
                label={copy.issueDate}
                required
                value={draft.issueDate}
                onChange={(e) => handleIssueDateChange(e.target.value)}
              />
              <Input
                type="date"
                label={copy.dueDate}
                required
                min={draft.issueDate}
                value={draft.dueDate}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    dueDate: e.target.value,
                    dueDateTouched: true,
                  }))
                }
              />
              <Select
                label={copy.currency}
                value={draft.currency}
                onChange={(e) =>
                  updateField('currency', e.target.value as CurrencyCode)
                }
              >
                {CURRENCIES.map((code) => (
                  <option key={code} value={code}>
                    {code}
                  </option>
                ))}
              </Select>
              <Select
                label={copy.docLanguage}
                value={draft.docLocale}
                onChange={(e) =>
                  updateField('docLocale', e.target.value as Locale)
                }
              >
                <option value="en">English</option>
                <option value="id">Bahasa Indonesia</option>
              </Select>
            </div>
          </Card>

          {/* 4. Line Items */}
          <Card variant="neutral" padding="md">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[16px] font-[500] text-[#17191c]">
                {copy.lineItemsTitle}
              </h2>
              <span className="text-[13px] text-[#777b86] tabular-nums">
                {draft.items.length}{' '}
                {draft.items.length === 1
                  ? copy.itemCountSingular
                  : copy.itemCountPlural}
              </span>
            </div>

            <div className="mt-4 space-y-3">
              {draft.items.map((item, idx) => {
                const descId = `item-desc-${item.id}`;
                const qtyId = `item-qty-${item.id}`;
                const unitId = `item-unit-${item.id}`;
                const priceId = `item-price-${item.id}`;
                const lineAmount = totals.item_amounts[idx] ?? 0;

                return (
                  <div
                    key={item.id}
                    className="rounded-[16px] border border-[#ececec] bg-white p-3.5"
                  >
                    <div className="flex items-start gap-2">
                      <div className="flex shrink-0 flex-col gap-1 pt-0.5">
                        <button
                          type="button"
                          onClick={() => handleMoveLine(idx, -1)}
                          disabled={idx === 0}
                          aria-label={`${copy.moveUp} #${idx + 1}`}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-full text-[#777b86] transition-colors hover:bg-[#f2f2f3] hover:text-[#17191c] disabled:cursor-not-allowed disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowUp
                            className="h-3.5 w-3.5"
                            strokeWidth={1.75}
                            aria-hidden="true"
                          />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMoveLine(idx, 1)}
                          disabled={idx === draft.items.length - 1}
                          aria-label={`${copy.moveDown} #${idx + 1}`}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-full text-[#777b86] transition-colors hover:bg-[#f2f2f3] hover:text-[#17191c] disabled:cursor-not-allowed disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowDown
                            className="h-3.5 w-3.5"
                            strokeWidth={1.75}
                            aria-hidden="true"
                          />
                        </button>
                      </div>

                      <div className="min-w-0 flex-1 space-y-2.5">
                        <div className="flex items-start gap-2">
                          <div className="min-w-0 flex-1">
                            <label htmlFor={descId} className="sr-only">
                              {copy.description} #{idx + 1}
                            </label>
                            <input
                              id={descId}
                              type="text"
                              placeholder={copy.descriptionPlaceholder}
                              value={item.description}
                              onChange={(e) =>
                                handleLineChange(item.id, {
                                  description: e.target.value,
                                })
                              }
                              className="w-full rounded-[12px] border border-[#ececec] bg-white px-3 py-2 text-[14px] text-[#17191c] placeholder:text-[#a3a6af] focus:border-[#17191c] focus:outline-none"
                            />
                          </div>
                          <button
                            type="button"
                            onClick={() => handleRemoveLine(item.id)}
                            disabled={draft.items.length <= 1}
                            aria-label={`${copy.removeLine} #${idx + 1}`}
                            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#777b86] transition-colors hover:bg-[#f2f2f3] hover:text-[#17191c] disabled:cursor-not-allowed disabled:opacity-30 cursor-pointer"
                          >
                            <Trash2
                              className="h-4 w-4"
                              strokeWidth={1.5}
                              aria-hidden="true"
                            />
                          </button>
                        </div>

                        <div className="grid grid-cols-12 items-end gap-2">
                          <div className="col-span-3 sm:col-span-2">
                            <label
                              htmlFor={qtyId}
                              className="mb-1 block text-[11px] text-[#777b86]"
                            >
                              {copy.qty}
                            </label>
                            <input
                              id={qtyId}
                              type="number"
                              step="any"
                              min="0"
                              value={item.quantity}
                              onChange={(e) =>
                                handleLineChange(item.id, {
                                  quantity: e.target.value,
                                })
                              }
                              className="w-full rounded-[12px] border border-[#ececec] bg-white px-2.5 py-2 text-right text-[14px] text-[#17191c] tabular-nums focus:border-[#17191c] focus:outline-none"
                            />
                          </div>

                          <div className="col-span-4 sm:col-span-3">
                            <label
                              htmlFor={unitId}
                              className="mb-1 block text-[11px] text-[#777b86]"
                            >
                              {copy.unit}
                            </label>
                            <input
                              id={unitId}
                              type="text"
                              placeholder={copy.unitPlaceholder}
                              value={item.unit}
                              onChange={(e) =>
                                handleLineChange(item.id, {
                                  unit: e.target.value,
                                })
                              }
                              className="w-full rounded-[12px] border border-[#ececec] bg-white px-2.5 py-2 text-[14px] text-[#17191c] placeholder:text-[#a3a6af] focus:border-[#17191c] focus:outline-none"
                            />
                          </div>

                          <div className="col-span-5 sm:col-span-4">
                            <label
                              htmlFor={priceId}
                              className="mb-1 block text-[11px] text-[#777b86]"
                            >
                              {copy.unitPrice} ({draft.currency})
                            </label>
                            <input
                              id={priceId}
                              type="number"
                              step={exponent > 0 ? '0.01' : '1'}
                              min="0"
                              placeholder="0"
                              value={item.unitPriceMajor}
                              onChange={(e) =>
                                handleLineChange(item.id, {
                                  unitPriceMajor: e.target.value,
                                })
                              }
                              className="w-full rounded-[12px] border border-[#ececec] bg-white px-2.5 py-2 text-right text-[14px] text-[#17191c] tabular-nums focus:border-[#17191c] focus:outline-none"
                            />
                          </div>

                          <div className="col-span-12 pt-1 text-right sm:col-span-3 sm:pt-0">
                            <span className="mb-1 block text-[11px] text-[#777b86]">
                              {copy.amount}
                            </span>
                            <p className="py-1.5 text-[14px] font-[500] text-[#17191c] tabular-nums truncate">
                              {formatMoney(
                                lineAmount,
                                draft.currency,
                                draft.docLocale,
                              )}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-3.5">
              <Button
                variant="ghost"
                size="sm"
                leftIcon={
                  <Plus
                    className="h-4 w-4"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                }
                onClick={handleAddLine}
                disabled={draft.items.length >= 50}
              >
                {copy.addLine}
              </Button>
            </div>
          </Card>

          {/* 5. Discount & Taxes */}
          <Card variant="neutral" padding="md">
            <h2 className="text-[16px] font-[500] text-[#17191c]">
              {copy.adjustmentsTitle}
            </h2>

            <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <Select
                label={copy.discount}
                value={draft.discountType}
                onChange={(e) => {
                  const next = e.target.value as DiscountType;
                  setDraft((prev) => ({
                    ...prev,
                    discountType: next,
                    discountInput: next === 'none' ? '' : prev.discountInput,
                  }));
                }}
              >
                <option value="none">{copy.discountNone}</option>
                <option value="percent">{copy.discountPercent}</option>
                <option value="fixed">{copy.discountFixed}</option>
              </Select>

              {draft.discountType !== 'none' && (
                <Input
                  type="number"
                  step={
                    draft.discountType === 'percent'
                      ? '0.1'
                      : exponent > 0
                        ? '0.01'
                        : '1'
                  }
                  min="0"
                  max={draft.discountType === 'percent' ? '100' : undefined}
                  label={
                    draft.discountType === 'percent'
                      ? copy.discountPercentLabel
                      : `${copy.discountFixedLabel} (${draft.currency})`
                  }
                  placeholder={draft.discountType === 'percent' ? '10' : '0'}
                  value={draft.discountInput}
                  onChange={(e) => updateField('discountInput', e.target.value)}
                  className="tabular-nums"
                />
              )}
            </div>

            {/* Tax presets & custom taxes */}
            <div className="mt-5">
              <div className="mb-2.5 flex items-center justify-between gap-2">
                <p className="text-[14px] font-[450] text-[#17191c]">
                  {copy.taxesLabel}
                </p>
                {!addingTax && activeTaxes.length < 10 && (
                  <button
                    type="button"
                    onClick={() => {
                      setAddingTax(true);
                      setTaxError(null);
                    }}
                    className="inline-flex items-center gap-1 text-[13px] font-[450] text-[#17191c] underline-offset-4 hover:underline cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{copy.addCustomTax}</span>
                  </button>
                )}
              </div>

              <div className="space-y-2">
                {/* Preset: PPN (editable %) */}
                <div
                  className={cn(
                    'flex items-center justify-between gap-3 rounded-[16px] border px-3.5 py-2 text-[14px] transition-colors',
                    draft.ppnEnabled
                      ? 'border-[#17191c] bg-white text-[#17191c]'
                      : 'border-[#ececec] bg-white/70 text-[#777b86] hover:bg-white',
                  )}
                >
                  <label
                    htmlFor="tax-preset-ppn"
                    className="flex flex-1 cursor-pointer items-center gap-2.5 py-0.5"
                  >
                    <input
                      id="tax-preset-ppn"
                      type="checkbox"
                      checked={draft.ppnEnabled}
                      onChange={(e) =>
                        updateField('ppnEnabled', e.target.checked)
                      }
                      className="h-4 w-4 rounded accent-[#17191c] cursor-pointer"
                    />
                    <span className="font-[450] text-[#17191c]">
                      PPN {effectivePpnRate}%
                    </span>
                  </label>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <span aria-hidden="true" className="text-[13px] text-[#777b86]">
                      +
                    </span>
                    <label htmlFor="tax-preset-ppn-rate" className="sr-only">
                      PPN percentage
                    </label>
                    <input
                      id="tax-preset-ppn-rate"
                      type="number"
                      step="0.1"
                      min="0"
                      max="100"
                      value={draft.ppnRate ?? '11'}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          ppnRate: e.target.value,
                          ppnEnabled: true,
                        }))
                      }
                      onBlur={(e) =>
                        updateField('ppnRate', String(clampRate(e.target.value, 11)))
                      }
                      className="w-[70px] rounded-[10px] border border-[#ececec] bg-[#fafafb] px-2 py-1 text-right text-[13px] font-[450] text-[#17191c] tabular-nums focus:border-[#17191c] focus:bg-white focus:outline-none"
                    />
                    <span className="text-[13px] text-[#777b86]">%</span>
                  </div>
                </div>

                {/* Preset: PPh 23 (editable %) */}
                <div
                  className={cn(
                    'flex items-center justify-between gap-3 rounded-[16px] border px-3.5 py-2 text-[14px] transition-colors',
                    draft.pph23Enabled
                      ? 'border-[#17191c] bg-white text-[#17191c]'
                      : 'border-[#ececec] bg-white/70 text-[#777b86] hover:bg-white',
                  )}
                >
                  <label
                    htmlFor="tax-preset-pph23"
                    className="flex flex-1 cursor-pointer items-center gap-2.5 py-0.5"
                  >
                    <input
                      id="tax-preset-pph23"
                      type="checkbox"
                      checked={draft.pph23Enabled}
                      onChange={(e) =>
                        updateField('pph23Enabled', e.target.checked)
                      }
                      className="h-4 w-4 rounded accent-[#17191c] cursor-pointer"
                    />
                    <span className="font-[450] text-[#17191c]">PPh 23</span>
                    <span className="text-[12px] text-[#777b86]">
                      ({copy.withholdingBadge})
                    </span>
                  </label>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <span aria-hidden="true" className="text-[13px] text-[#777b86]">
                      −
                    </span>
                    <label htmlFor="tax-preset-pph23-rate" className="sr-only">
                      PPh 23 percentage
                    </label>
                    <input
                      id="tax-preset-pph23-rate"
                      type="number"
                      step="0.1"
                      min="0"
                      max="100"
                      value={draft.pph23Rate ?? '2'}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          pph23Rate: e.target.value,
                          pph23Enabled: true,
                        }))
                      }
                      onBlur={(e) =>
                        updateField('pph23Rate', String(clampRate(e.target.value, 2)))
                      }
                      className="w-[70px] rounded-[10px] border border-[#ececec] bg-[#fafafb] px-2 py-1 text-right text-[13px] font-[450] text-[#17191c] tabular-nums focus:border-[#17191c] focus:bg-white focus:outline-none"
                    />
                    <span className="text-[13px] text-[#777b86]">%</span>
                  </div>
                </div>

                {/* Custom taxes (editable %) */}
                {draft.customTaxes.map((tx) => (
                  <div
                    key={tx.id}
                    className={cn(
                      'flex items-center justify-between gap-2 rounded-[16px] border px-3.5 py-2 text-[14px] transition-colors',
                      tx.enabled
                        ? 'border-[#17191c] bg-white text-[#17191c]'
                        : 'border-[#ececec] bg-white/70 text-[#777b86]',
                    )}
                  >
                    <label
                      htmlFor={`custom-tax-${tx.id}`}
                      className="flex flex-1 cursor-pointer items-center gap-2.5 py-0.5"
                    >
                      <input
                        id={`custom-tax-${tx.id}`}
                        type="checkbox"
                        checked={tx.enabled}
                        onChange={() => toggleCustomTax(tx.id)}
                        className="h-4 w-4 rounded accent-[#17191c] cursor-pointer"
                      />
                      <span className="font-[450] text-[#17191c]">
                        {tx.name}
                      </span>
                      {tx.is_withholding && (
                        <span className="text-[12px] text-[#777b86]">
                          ({copy.withholdingBadge})
                        </span>
                      )}
                    </label>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <span aria-hidden="true" className="text-[13px] text-[#777b86]">
                        {tx.is_withholding ? '−' : '+'}
                      </span>
                      <label htmlFor={`custom-tax-rate-${tx.id}`} className="sr-only">
                        {tx.name} percentage
                      </label>
                      <input
                        id={`custom-tax-rate-${tx.id}`}
                        type="number"
                        step="0.1"
                        min="0"
                        max="100"
                        value={tx.rate}
                        onChange={(e) =>
                          updateCustomTaxRate(tx.id, e.target.value)
                        }
                        className="w-[70px] rounded-[10px] border border-[#ececec] bg-[#fafafb] px-2 py-1 text-right text-[13px] font-[450] text-[#17191c] tabular-nums focus:border-[#17191c] focus:bg-white focus:outline-none"
                      />
                      <span className="text-[13px] text-[#777b86]">%</span>
                      <button
                        type="button"
                        onClick={() => removeCustomTax(tx.id)}
                        aria-label={`${copy.removeTax} ${tx.name}`}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-full text-[#777b86] hover:bg-[#f2f2f3] hover:text-[#17191c] cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Add Custom Tax inline box */}
              {addingTax && (
                <div className="mt-3 rounded-[16px] border border-[#ececec] bg-white p-4 space-y-3">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <Input
                      label={copy.customTaxName}
                      placeholder={copy.customTaxNamePlaceholder}
                      value={newTaxName}
                      onChange={(e) => setNewTaxName(e.target.value)}
                    />
                    <Input
                      type="number"
                      step="0.1"
                      min="0"
                      max="100"
                      label={copy.customTaxRate}
                      placeholder="10"
                      className="tabular-nums"
                      value={newTaxRate}
                      onChange={(e) => setNewTaxRate(e.target.value)}
                    />
                  </div>
                  <label
                    htmlFor="new-tax-withholding"
                    className="flex cursor-pointer items-center gap-2.5 text-[13px] text-[#17191c]"
                  >
                    <input
                      id="new-tax-withholding"
                      type="checkbox"
                      checked={newTaxWithholding}
                      onChange={(e) => setNewTaxWithholding(e.target.checked)}
                      className="h-4 w-4 rounded accent-[#17191c]"
                    />
                    <span>{copy.customTaxWithholding}</span>
                  </label>
                  {taxError && (
                    <p
                      role="alert"
                      className="text-[13px] text-[#5d2a1a]"
                    >
                      {taxError}
                    </p>
                  )}
                  <div className="flex items-center gap-2">
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={handleAddCustomTax}
                    >
                      {copy.customTaxAddBtn}
                    </Button>
                    <Button
                      variant="subtle"
                      size="sm"
                      onClick={() => {
                        setAddingTax(false);
                        setTaxError(null);
                      }}
                    >
                      {copy.customTaxCancelBtn}
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </Card>

          {/* 6. Notes & Terms */}
          <Card variant="neutral" padding="md">
            <h2 className="text-[16px] font-[500] text-[#17191c]">
              {copy.notesTermsTitle}
            </h2>
            <div className="mt-4 space-y-3.5">
              <Textarea
                label={copy.notes}
                rows={2}
                placeholder={copy.notesPlaceholder}
                value={draft.notes}
                onChange={(e) => updateField('notes', e.target.value)}
              />
              <Textarea
                label={copy.terms}
                rows={2}
                placeholder={copy.termsPlaceholder}
                value={draft.terms}
                onChange={(e) => updateField('terms', e.target.value)}
              />
            </div>
          </Card>

          {/* 7. Age & Legal Consent + Primary Submit */}
          <Card variant="paper" padding="md" className="space-y-4">
            <div className="flex items-start gap-3">
              <input
                id="guest-age-consent"
                type="checkbox"
                checked={ageConfirmed}
                onChange={(e) => {
                  setAgeConfirmed(e.target.checked);
                  if (e.target.checked && error === copy.errAgeConsent) {
                    setError(null);
                  }
                }}
                className="mt-1 h-4 w-4 shrink-0 rounded accent-[#17191c] cursor-pointer"
              />
              <label
                htmlFor="guest-age-consent"
                className="cursor-pointer text-[14px] leading-[1.5] text-[#17191c]"
              >
                {copy.consentPrefix}
                <Link
                  href="/terms"
                  className="font-[500] underline underline-offset-4 hover:text-[#777b86]"
                >
                  {copy.consentTerms}
                </Link>
                {copy.consentAnd}
                <Link
                  href="/privacy"
                  className="font-[500] underline underline-offset-4 hover:text-[#777b86]"
                >
                  {copy.consentPrivacy}
                </Link>
                {copy.consentSuffix}
              </label>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-[13px] text-[#777b86]">{copy.noAccountHint}</p>
              <ParticleButton
                type="button"
                variant="primary"
                size="lg"
                disabled={saving}
                onClick={() => handleFinalize(undefined, true)}
                pendingLabel={copy.finalizingBtn}
                successLabel={locale === 'id' ? 'Invoice siap!' : 'Invoice ready!'}
                errorLabel={locale === 'id' ? 'Periksa formulir' : 'Check form'}
                leftIcon={
                  <FileText
                    className="h-4 w-4"
                    strokeWidth={1.6}
                    aria-hidden="true"
                  />
                }
                className="w-full sm:w-auto"
              >
                {copy.finalizeBtn}
              </ParticleButton>
            </div>
          </Card>
        </form>

        {/* RIGHT COLUMN (45%): Sticky Live A4 Editorial Preview */}
        <div
          className={cn(
            'lg:sticky lg:top-24 print:block',
            mobileView === 'edit' && 'hidden lg:block',
          )}
        >
          <div className="steep-no-print mb-3 flex items-center justify-between gap-2 px-1">
            <div className="flex items-center gap-2 text-[13px] text-[#777b86]">
              <span
                aria-hidden="true"
                className="inline-block h-2 w-2 rounded-full bg-[#17191c]"
              />
              <span>{copy.livePreview}</span>
            </div>
            <button
              type="button"
              onClick={() => handlePrintPreview(false)}
              className="inline-flex items-center gap-1.5 text-[13px] text-[#777b86] transition-colors hover:text-[#17191c] cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{copy.quickPrint}</span>
            </button>
          </div>

          <div className="steep-print-document">
            <InvoiceDocument data={documentData} compact />
          </div>
        </div>
      </div>

      {/* Sticky Mobile Bottom CTA Bar */}
      <div className="steep-no-print fixed inset-x-0 bottom-0 z-30 flex items-center justify-between gap-3 border-t border-[#ececec] bg-white/95 px-4 py-3 backdrop-blur-sm lg:hidden">
        <div className="min-w-0">
          <p className="text-[11px] text-[#777b86]">{copy.totalLabel}</p>
          <p className="truncate text-[16px] font-[500] text-[#17191c] tabular-nums">
            {formatMoney(totals.amount_due, draft.currency, draft.docLocale)}
          </p>
        </div>
        <ParticleButton
          variant="primary"
          size="md"
          disabled={saving}
          onClick={() => handleFinalize(undefined, true)}
          pendingLabel={copy.finalizingBtn}
          successLabel={locale === 'id' ? 'Siap!' : 'Ready!'}
          errorLabel={locale === 'id' ? 'Periksa' : 'Check form'}
        >
          {copy.finalizeBtn}
        </ParticleButton>
      </div>

      {/* Post-Creation Success & Account Offer Modal */}
      <Modal
        open={successModalOpen && Boolean(savedResult)}
        onOpenChange={setSuccessModalOpen}
        title={copy.modalTitle}
        description={copy.modalDescription}
        className="max-w-[580px]"
      >
        {savedResult && (
          <div className="space-y-5">
            {/* Animated confirmation + invoice summary */}
            <div className="flex items-center justify-between gap-4 rounded-[16px] bg-[#f2f2f3] p-4">
              <div className="flex items-center gap-3 min-w-0">
                <span
                  aria-hidden="true"
                  className="steep-check-pop inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#17191c] text-white"
                >
                  <Check className="h-5 w-5" strokeWidth={2} />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-[15px] font-[500] text-[#17191c] tabular-nums">
                    {summaryNumber}
                  </p>
                  <p className="truncate text-[13px] text-[#777b86]">
                    {summaryClient || copy.clientLabel}
                  </p>
                </div>
              </div>
              <div className="shrink-0 text-right">
                <p className="text-[11px] text-[#777b86]">{copy.totalLabel}</p>
                <p className="text-[17px] font-[500] text-[#17191c] tabular-nums">
                  {summaryTotal}
                </p>
              </div>
            </div>

            {/* Share & Download Action Buttons */}
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <Button
                variant="primary"
                size="md"
                leftIcon={
                  <Printer
                    className="h-4 w-4"
                    strokeWidth={1.6}
                    aria-hidden="true"
                  />
                }
                onClick={() => handlePrintPreview(true)}
                className="w-full"
              >
                {copy.printPreviewBtn}
              </Button>

              <Button
                variant="ghost"
                size="md"
                loading={downloadingPdf}
                leftIcon={
                  <Download
                    className="h-4 w-4"
                    strokeWidth={1.6}
                    aria-hidden="true"
                  />
                }
                onClick={handleDownloadPdf}
                className="w-full"
              >
                {downloadingPdf ? copy.downloadingPdfBtn : copy.downloadPdfBtn}
              </Button>

              <ParticleButton
                variant="subtle"
                size="md"
                fullWidth
                leftIcon={
                  <Copy
                    className="h-4 w-4"
                    strokeWidth={1.6}
                    aria-hidden="true"
                  />
                }
                onClick={handleCopyLink}
                successLabel={copy.copiedLinkBtn}
                errorLabel={locale === 'id' ? 'Gagal salin' : 'Copy failed'}
              >
                {copy.copyLinkBtn}
              </ParticleButton>

              <a
                href={getWhatsAppShareUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full border border-transparent bg-[#f2f2f3] px-5 text-[16px] font-normal leading-none text-[#17191c] transition-colors hover:bg-[#e7e7e9] whitespace-nowrap"
              >
                <MessageCircle
                  className="h-4 w-4 shrink-0"
                  strokeWidth={1.6}
                  aria-hidden="true"
                />
                <span>{copy.whatsappBtn}</span>
              </a>
            </div>

            {/* Public URL subtle open link */}
            <div className="flex items-center justify-between gap-2 rounded-[12px] border border-[#ececec] px-3.5 py-2 text-[13px] text-[#777b86]">
              <span className="truncate tabular-nums">{savedResult.public_url}</span>
              <a
                href={savedResult.public_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex shrink-0 items-center gap-1 font-[480] text-[#17191c] underline-offset-4 hover:underline"
              >
                <span>{copy.viewPublicBtn}</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>

            {/* Prominent Account Creation Offer Card (Steep Blush Peach) */}
            <div className="rounded-[20px] bg-[#fbe1d1] p-5 text-[#5d2a1a]">
              <p className="text-[16px] font-[500] leading-[1.35]">
                {copy.offerTitle}
              </p>
              <p className="mt-1.5 text-[14px] leading-[1.5] text-[#5d2a1a]/85">
                {copy.offerBody}
              </p>
              <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:items-center">
                <Button
                  variant="primary"
                  size="md"
                  leftIcon={
                    <UserPlus
                      className="h-4 w-4"
                      strokeWidth={1.6}
                      aria-hidden="true"
                    />
                  }
                  onClick={handleCreateAccountAndClaim}
                  className="w-full sm:w-auto"
                >
                  {copy.offerPrimaryCta}
                </Button>
                <button
                  type="button"
                  onClick={() => setSuccessModalOpen(false)}
                  className="inline-flex h-11 items-center justify-center rounded-full px-4 text-[14px] font-[450] text-[#5d2a1a] underline-offset-4 transition-colors hover:bg-[#5d2a1a]/10 hover:underline cursor-pointer"
                >
                  {copy.offerSecondaryCta}
                </button>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
