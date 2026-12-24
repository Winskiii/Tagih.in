import { redirect } from '@/i18n/routing';

export default async function AppIndexPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  redirect({ href: '/app/dashboard', locale: locale as 'en' | 'id' });
}
