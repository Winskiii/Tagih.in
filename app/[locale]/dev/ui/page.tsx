'use client';

import * as React from 'react';
import { Plus, Send, Copy } from 'lucide-react';
import { Link } from '@/i18n/routing';
import {
  Avatar,
  Badge,
  Button,
  Card,
  CategoryTag,
  Input,
  Logo,
  LogoMark,
  Modal,
  SegmentedTabs,
  Select,
  Skeleton,
  SkeletonCard,
  SkeletonTableRows,
  StatusBadge,
  Textarea,
  useToast,
} from '@/components/ui';
import { LanguageSwitcher } from '@/components/layout/LanguageSwitcher';
import type { DisplayInvoiceStatus } from '@/lib/types';

const TOKENS = [
  { name: 'Ink Black', hex: '#17191c', dark: true },
  { name: 'Paper White', hex: '#ffffff', dark: false },
  { name: 'Mist Gray', hex: '#f2f2f3', dark: false },
  { name: 'Fog White', hex: '#fafafb', dark: false },
  { name: 'Slate Gray', hex: '#777b86', dark: true },
  { name: 'Slate AA (<15px)', hex: '#6b6f7a', dark: true },
  { name: 'Ash Gray', hex: '#979799', dark: true },
  { name: 'Smoke Gray', hex: '#a3a6af', dark: true },
  { name: 'Hairline', hex: '#ececec', dark: false },
  { name: 'Blush Peach', hex: '#fbe1d1', dark: false },
  { name: 'Sienna Brown', hex: '#5d2a1a', dark: true },
];

const ALL_STATUSES: DisplayInvoiceStatus[] = [
  'draft',
  'sent',
  'viewed',
  'partially_paid',
  'paid',
  'overdue',
  'void',
];

export default function DevUiKitchenSinkPage() {
  const { toast } = useToast();
  const [tab, setTab] = React.useState('all');
  const [modalOpen, setModalOpen] = React.useState(false);

  return (
    <div className="min-h-screen bg-white text-[#17191c]">
      <header className="sticky top-0 z-30 border-b border-[#ececec] bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex h-18 max-w-[1200px] items-center justify-between px-6 lg:px-10">
          <div className="flex items-center gap-3">
            <Link href="/">
              <Logo size="md" />
            </Link>
            <Badge variant="neutral">Steep UI Kit</Badge>
          </div>
          <div className="flex items-center gap-3">
            <LanguageSwitcher />
            <Link
              href="/app/dashboard"
              className="text-[15px] text-[#17191c] underline-offset-4 hover:underline"
            >
              Dashboard →
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1200px] space-y-16 px-6 py-14 lg:px-10">
        {/* Intro & Brand */}
        <section>
          <CategoryTag>Design System</CategoryTag>
          <h1 className="font-serif-display mt-2 text-[44px] font-normal leading-[1.15] tracking-[-0.66px] md:text-[64px]">
            Serif invoicing on <em className="italic">warm</em> paper.
          </h1>
          <p className="mt-4 max-w-[640px] text-[17px] leading-[1.45] text-[#777b86]">
            97% achromatic monochrome with Blush Peach and Sienna Brown as the
            only chromatic pair. Zero green, blue, red, or purple.
          </p>
          <div className="mt-6 flex items-center gap-6">
            <Logo size="lg" />
            <Logo size="md" />
            <LogoMark />
          </div>
        </section>

        {/* Color Tokens */}
        <section className="border-t border-[#ececec] pt-12">
          <CategoryTag>Colors</CategoryTag>
          <h2 className="font-serif-display mt-2 text-[32px] font-normal">
            Steep Palette
          </h2>
          <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {TOKENS.map((tok) => (
              <div
                key={tok.name}
                className="overflow-hidden rounded-[16px] border border-[#ececec] bg-white"
              >
                <div
                  className="h-16 w-full"
                  style={{ backgroundColor: tok.hex }}
                />
                <div className="p-3">
                  <p className="text-[13px] font-[450] text-[#17191c]">
                    {tok.name}
                  </p>
                  <p className="mt-0.5 text-[12px] text-[#6b6f7a] tabular-nums">
                    {tok.hex}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Typography */}
        <section className="border-t border-[#ececec] pt-12">
          <CategoryTag>Typography</CategoryTag>
          <h2 className="font-serif-display mt-2 text-[32px] font-normal">
            Source Serif 4 (400 only) &amp; Inter
          </h2>
          <Card variant="neutral" padding="lg" className="mt-6 space-y-5">
            <div>
              <span className="text-[12px] text-[#979799]">
                Display · 90px / 400
              </span>
              <p className="font-serif-display text-[48px] leading-[1.15] tracking-[-0.025em] md:text-[72px]">
                Get paid like you <em className="italic">mean</em> it.
              </p>
            </div>
            <div>
              <span className="text-[12px] text-[#979799]">
                Heading · 44px / 400
              </span>
              <p className="font-serif-display text-[36px] leading-[1.2] tracking-[-0.66px] md:text-[44px]">
                Good morning, <em className="italic">Raka</em>.
              </p>
            </div>
            <div>
              <span className="text-[12px] text-[#979799]">
                Heading-sm &amp; Tabular numerals · 26px / 480
              </span>
              <p className="text-[26px] font-[480] tracking-[-0.23px] tabular-nums">
                Rp 14.715.000 · $4,250.00
              </p>
            </div>
          </Card>
        </section>

        {/* Buttons */}
        <section className="border-t border-[#ececec] pt-12">
          <CategoryTag>Controls</CategoryTag>
          <h2 className="font-serif-display mt-2 text-[32px] font-normal">
            Pill Buttons &amp; Pairs
          </h2>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Button variant="primary">Primary filled</Button>
            <Button variant="ghost">Secondary ghost</Button>
            <Button variant="subtle">Subtle mist</Button>
            <Button variant="danger">Destructive peach</Button>
            <Button variant="link">Text link →</Button>
            <Button variant="icon" aria-label="Add">
              <Plus className="h-5 w-5" strokeWidth={1.5} />
            </Button>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Button
              variant="primary"
              size="sm"
              leftIcon={<Send className="h-3.5 w-3.5" strokeWidth={1.5} />}
            >
              Small primary
            </Button>
            <Button variant="ghost" size="sm">
              Small ghost
            </Button>
            <Button variant="primary" loading>
              Saving
            </Button>
            <Button variant="primary" disabled>
              Disabled
            </Button>
          </div>
        </section>

        {/* Status Badges */}
        <section className="border-t border-[#ececec] pt-12">
          <CategoryTag>Status</CategoryTag>
          <h2 className="font-serif-display mt-2 text-[32px] font-normal">
            Invoice Status Badges
          </h2>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            {ALL_STATUSES.map((st) => (
              <StatusBadge key={st} status={st} />
            ))}
          </div>
        </section>

        {/* Cards */}
        <section className="border-t border-[#ececec] pt-12">
          <CategoryTag>Surfaces</CategoryTag>
          <h2 className="font-serif-display mt-2 text-[32px] font-normal">
            Neutral, Artifact &amp; Single Peach Card
          </h2>
          <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-3">
            <Card variant="neutral" padding="lg">
              <CategoryTag>Neutral Mist</CategoryTag>
              <h3 className="mt-2 text-[20px] font-[500]">
                Quiet container
              </h3>
              <p className="mt-2 text-[15px] text-[#777b86]">
                #f2f2f3 background, 24px radius, zero shadow, zero border.
              </p>
            </Card>

            <Card variant="artifact" padding="lg">
              <CategoryTag>Floating Artifact</CategoryTag>
              <h3 className="mt-2 text-[20px] font-[500]">
                Elevated document
              </h3>
              <p className="mt-2 text-[15px] text-[#777b86]">
                Paper White, 20px radius, subtle 10% shadow for product
                surfaces.
              </p>
            </Card>

            <Card variant="peach" padding="lg">
              <p className="text-[14px] text-[#5d2a1a]/75">
                Accent Peach (Max 1 / screen)
              </p>
              <h3 className="mt-2 text-[20px] font-[500] text-[#5d2a1a]">
                Editorial highlight
              </h3>
              <p className="mt-2 text-[15px] text-[#5d2a1a]/85">
                #fbe1d1 background with #5d2a1a Sienna ink. No shadow.
              </p>
            </Card>
          </div>
        </section>

        {/* Form Inputs */}
        <section className="border-t border-[#ececec] pt-12">
          <CategoryTag>Forms</CategoryTag>
          <h2 className="font-serif-display mt-2 text-[32px] font-normal">
            Inputs, Select &amp; Textarea
          </h2>
          <Card variant="neutral" padding="lg" className="mt-6">
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <Input
                label="Business name"
                placeholder="Studio Raka"
                hint="Displayed on invoices and PDF headers."
              />
              <Input
                label="NPWP"
                defaultValue="1234"
                error="NPWP should contain 15 or 16 digits."
              />
              <Select label="Default currency" defaultValue="IDR">
                <option value="IDR">IDR — Indonesian Rupiah</option>
                <option value="USD">USD — US Dollar</option>
                <option value="SGD">SGD — Singapore Dollar</option>
              </Select>
              <Input
                label="Disabled input"
                defaultValue="INV-2026-0042"
                disabled
              />
              <Textarea
                containerClassName="md:col-span-2"
                label="Invoice notes"
                placeholder="Thank you for your business."
              />
            </div>
          </Card>
        </section>

        {/* Tabs, Avatars, Dialog & Toast */}
        <section className="border-t border-[#ececec] pt-12">
          <CategoryTag>Interactive</CategoryTag>
          <h2 className="font-serif-display mt-2 text-[32px] font-normal">
            Tabs, Avatars, Dialog &amp; Toasts
          </h2>

          <div className="mt-6 space-y-8">
            <div>
              <SegmentedTabs
                value={tab}
                onChange={setTab}
                items={[
                  { value: 'all', label: 'All', count: 12 },
                  { value: 'draft', label: 'Draft', count: 2 },
                  { value: 'sent', label: 'Sent', count: 4 },
                  { value: 'overdue', label: 'Overdue', count: 1 },
                  { value: 'paid', label: 'Paid', count: 5 },
                ]}
              />
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <Avatar initials="RP" tint="mist" />
              <Avatar initials="AF" tint="mist" cursorMotif />
              <Avatar initials="SN" tint="peach" />
              <Avatar initials="TG" tint="ink" />
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Button variant="primary" onClick={() => setModalOpen(true)}>
                Open dialog
              </Button>
              <Button
                variant="ghost"
                leftIcon={<Copy className="h-4 w-4" strokeWidth={1.5} />}
                onClick={() =>
                  toast({
                    title: 'Sent to budi@acme.co',
                    variant: 'success',
                    actionLabel: 'Copy link',
                    onAction: () =>
                      toast({ title: 'Public invoice link copied' }),
                  })
                }
              >
                Trigger success toast
              </Button>
              <Button
                variant="subtle"
                onClick={() =>
                  toast({
                    title: 'Payment link expired',
                    description: 'Regenerate a fresh checkout link to continue.',
                    variant: 'error',
                  })
                }
              >
                Trigger error toast
              </Button>
            </div>
          </div>

          <Modal
            open={modalOpen}
            onOpenChange={setModalOpen}
            title="Send invoice"
            description="Deliver INV-2026-0042 with a shareable payment link and attached A4 PDF."
            footer={
              <>
                <Button variant="ghost" onClick={() => setModalOpen(false)}>
                  Cancel
                </Button>
                <Button
                  variant="primary"
                  onClick={() => {
                    setModalOpen(false);
                    toast({
                      title: 'Invoice sent',
                      description: 'Delivered to finance@acme.co.id',
                      variant: 'success',
                    });
                  }}
                >
                  Send now
                </Button>
              </>
            }
          >
            <div className="space-y-4">
              <Input
                label="Recipient email"
                defaultValue="finance@acme.co.id"
              />
              <Textarea
                label="Message"
                defaultValue="Hi team, please find invoice INV-2026-0042 attached. You can settle directly via QRIS or Virtual Account."
              />
            </div>
          </Modal>
        </section>

        {/* Skeletons */}
        <section className="border-t border-[#ececec] pt-12 pb-12">
          <CategoryTag>Loading</CategoryTag>
          <h2 className="font-serif-display mt-2 text-[32px] font-normal">
            Mist Skeletons
          </h2>
          <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-3">
            <SkeletonCard />
            <SkeletonCard />
            <div className="space-y-3 rounded-[24px] border border-[#ececec] p-6">
              <Skeleton className="h-5 w-1/2" rounded="pill" />
              <Skeleton className="h-11 w-full" rounded="input" />
              <Skeleton className="h-11 w-32" rounded="pill" />
            </div>
          </div>
          <div className="mt-6">
            <SkeletonTableRows rows={3} />
          </div>
        </section>
      </main>
    </div>
  );
}
