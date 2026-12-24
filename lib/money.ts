import Decimal from 'decimal.js-light';
import type { CurrencyCode, Locale } from './types';

export const CURRENCY_EXPONENTS: Record<CurrencyCode, number> = {
  IDR: 0,
  USD: 2,
  SGD: 2,
  EUR: 2,
  AUD: 2,
};

export const CURRENCY_SYMBOLS: Record<CurrencyCode, string> = {
  IDR: 'Rp',
  USD: '$',
  SGD: 'S$',
  EUR: '€',
  AUD: 'A$',
};

export function getCurrencyExponent(currency: CurrencyCode): number {
  return CURRENCY_EXPONENTS[currency];
}

/**
 * Round to nearest integer using HALF_UP (ties away from zero).
 * Uses decimal.js-light to avoid IEEE-754 floating-point drift.
 */
export function roundHalfUp(value: number | string | Decimal): number {
  const dec = value instanceof Decimal ? value : new Decimal(value);
  const rounded = dec.toDecimalPlaces(0, Decimal.ROUND_HALF_UP).toNumber();
  return Object.is(rounded, -0) ? 0 : rounded;
}

/**
 * Convert a major-unit amount (e.g. 19.99 USD or 1500000 IDR)
 * into integer minor units (e.g. 1999 cents or 1500000 rupiah).
 */
export function toMinorUnits(
  major: number | string,
  currency: CurrencyCode,
): number {
  const cleaned = typeof major === 'string' ? major.trim() : major;
  if (cleaned === '' || cleaned === null || cleaned === undefined) {
    return 0;
  }
  const exp = getCurrencyExponent(currency);
  const factor = new Decimal(10).pow(exp);
  return roundHalfUp(new Decimal(cleaned).mul(factor));
}

/**
 * Convert integer minor units back into a major-unit number for display/editing.
 */
export function fromMinorUnits(minor: number, currency: CurrencyCode): number {
  const exp = getCurrencyExponent(currency);
  if (exp === 0) {
    return Object.is(minor, -0) ? 0 : minor;
  }
  const factor = new Decimal(10).pow(exp);
  const value = new Decimal(minor).div(factor).toNumber();
  return Object.is(value, -0) ? 0 : value;
}

function resolveNumberLocale(locale: Locale | string): string {
  return locale.toLowerCase().startsWith('id') ? 'id-ID' : 'en-US';
}

function currencyPrefix(currency: CurrencyCode): string {
  const symbol = CURRENCY_SYMBOLS[currency];
  return currency === 'IDR' ? `${symbol} ` : symbol;
}

/**
 * Format an integer minor-unit amount into a localized currency string.
 * Examples:
 * - formatMoney(1250000, 'IDR', 'id') => 'Rp 1.250.000'
 * - formatMoney(1250000, 'IDR', 'en') => 'Rp 1,250,000'
 * - formatMoney(125000, 'USD', 'en')  => '$1,250.00'
 */
export function formatMoney(
  minorAmount: number,
  currency: CurrencyCode,
  locale: Locale | string = 'en',
): string {
  const exp = getCurrencyExponent(currency);
  const isNegative = minorAmount < 0;
  const absMajor = fromMinorUnits(Math.abs(minorAmount), currency);
  const numberLocale = resolveNumberLocale(locale);

  const formattedNumber = new Intl.NumberFormat(numberLocale, {
    minimumFractionDigits: exp,
    maximumFractionDigits: exp,
  }).format(absMajor);

  const sign = isNegative ? '-' : '';
  return `${sign}${currencyPrefix(currency)}${formattedNumber}`;
}

function formatCompactDecimal(value: number, numberLocale: string): string {
  const rounded = new Decimal(value)
    .toDecimalPlaces(1, Decimal.ROUND_HALF_UP)
    .toNumber();
  const hasFraction = !Number.isInteger(rounded);

  return new Intl.NumberFormat(numberLocale, {
    minimumFractionDigits: hasFraction ? 1 : 0,
    maximumFractionDigits: 1,
  }).format(rounded);
}

/**
 * Format an integer minor-unit amount in compact notation for stat cards & charts.
 * Examples:
 * - formatCompactMoney(48200000, 'IDR', 'id') => 'Rp 48,2 jt'
 * - formatCompactMoney(48200000, 'IDR', 'en') => 'Rp 48.2M'
 * - formatCompactMoney(1250000, 'USD', 'en')  => '$12.5K'
 */
export function formatCompactMoney(
  minorAmount: number,
  currency: CurrencyCode,
  locale: Locale | string = 'en',
): string {
  const isNegative = minorAmount < 0;
  const absMajor = fromMinorUnits(Math.abs(minorAmount), currency);
  const isIndonesian = locale.toLowerCase().startsWith('id');
  const numberLocale = resolveNumberLocale(locale);
  const sign = isNegative ? '-' : '';
  const prefix = currencyPrefix(currency);

  if (absMajor < 1000) {
    return formatMoney(minorAmount, currency, locale);
  }

  if (isIndonesian) {
    if (absMajor >= 1_000_000_000_000) {
      return `${sign}${prefix}${formatCompactDecimal(absMajor / 1_000_000_000_000, numberLocale)} T`;
    }
    if (absMajor >= 1_000_000_000) {
      return `${sign}${prefix}${formatCompactDecimal(absMajor / 1_000_000_000, numberLocale)} M`;
    }
    if (absMajor >= 1_000_000) {
      return `${sign}${prefix}${formatCompactDecimal(absMajor / 1_000_000, numberLocale)} jt`;
    }
    return `${sign}${prefix}${formatCompactDecimal(absMajor / 1_000, numberLocale)} rb`;
  }

  if (absMajor >= 1_000_000_000_000) {
    return `${sign}${prefix}${formatCompactDecimal(absMajor / 1_000_000_000_000, numberLocale)}T`;
  }
  if (absMajor >= 1_000_000_000) {
    return `${sign}${prefix}${formatCompactDecimal(absMajor / 1_000_000_000, numberLocale)}B`;
  }
  if (absMajor >= 1_000_000) {
    return `${sign}${prefix}${formatCompactDecimal(absMajor / 1_000_000, numberLocale)}M`;
  }
  return `${sign}${prefix}${formatCompactDecimal(absMajor / 1_000, numberLocale)}K`;
}
