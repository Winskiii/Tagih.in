'use client';

import * as React from 'react';
import {
  Area,
  AreaChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
} from 'recharts';
import { formatMoney } from '@/lib/money';
import type { CurrencyCode, Locale, MonthlyRevenuePoint } from '@/lib/types';

export interface RevenueChartProps {
  data: MonthlyRevenuePoint[];
  currency: CurrencyCode;
  locale: Locale;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{
    value?: number;
    payload?: MonthlyRevenuePoint;
  }>;
  currency: CurrencyCode;
  locale: Locale;
}

function SteepChartTooltip({
  active,
  payload,
  currency,
  locale,
}: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const point = payload[0];
  const amount = typeof point.value === 'number' ? point.value : 0;
  const label = point.payload?.label ?? '';

  return (
    <div className="rounded-[16px] bg-white px-3.5 py-2.5 text-[#17191c] shadow-[var(--shadow-subtle)]">
      <p className="text-[12px] font-normal text-[#979799]">{label}</p>
      <p className="tabular-nums mt-0.5 text-[15px] font-[480] text-[#17191c]">
        {formatMoney(amount, currency, locale)}
      </p>
    </div>
  );
}

export function RevenueChart({ data, currency, locale }: RevenueChartProps) {
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <div
        aria-hidden="true"
        className="h-[240px] w-full animate-pulse rounded-[16px] bg-[#f2f2f3]"
      />
    );
  }

  return (
    <div className="h-[240px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart
          data={data}
          margin={{ top: 12, right: 12, left: 12, bottom: 4 }}
        >
          <defs>
            <linearGradient id="steepPeachFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fbe1d1" stopOpacity={0.35} />
              <stop offset="100%" stopColor="#fbe1d1" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <XAxis
            dataKey="label"
            axisLine={false}
            tickLine={false}
            dy={8}
            tick={{ fill: '#979799', fontSize: 13 }}
          />
          <Tooltip
            cursor={{
              stroke: '#ececec',
              strokeWidth: 1,
            }}
            content={
              <SteepChartTooltip currency={currency} locale={locale} />
            }
          />
          <Area
            type="monotone"
            dataKey="amount"
            stroke="#5d2a1a"
            strokeWidth={2}
            strokeLinecap="round"
            fill="url(#steepPeachFill)"
            isAnimationActive={false}
            dot={false}
            activeDot={{
              r: 4,
              fill: '#5d2a1a',
              stroke: '#ffffff',
              strokeWidth: 2,
            }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
