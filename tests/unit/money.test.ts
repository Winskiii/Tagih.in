import { describe, expect, it } from 'vitest';
import {
  CURRENCY_EXPONENTS,
  CURRENCY_SYMBOLS,
  formatCompactMoney,
  formatMoney,
  fromMinorUnits,
  getCurrencyExponent,
  roundHalfUp,
  toMinorUnits,
} from '@/lib/money';

describe('lib/money', () => {
  describe('currency metadata', () => {
    it('defines expected currency exponents', () => {
      expect(CURRENCY_EXPONENTS).toEqual({
        IDR: 0,
        USD: 2,
        SGD: 2,
        EUR: 2,
        AUD: 2,
      });
      expect(getCurrencyExponent('IDR')).toBe(0);
      expect(getCurrencyExponent('USD')).toBe(2);
      expect(getCurrencyExponent('SGD')).toBe(2);
      expect(getCurrencyExponent('EUR')).toBe(2);
      expect(getCurrencyExponent('AUD')).toBe(2);
    });

    it('defines expected currency symbols', () => {
      expect(CURRENCY_SYMBOLS).toEqual({
        IDR: 'Rp',
        USD: '$',
        SGD: 'S$',
        EUR: '€',
        AUD: 'A$',
      });
    });
  });

  describe('roundHalfUp', () => {
    it('rounds positive half-way values away from zero', () => {
      expect(roundHalfUp(0.5)).toBe(1);
      expect(roundHalfUp(2.5)).toBe(3);
      expect(roundHalfUp(3.5)).toBe(4);
      expect(roundHalfUp('499.5')).toBe(500);
    });

    it('rounds values below .5 down and above .5 up', () => {
      expect(roundHalfUp(2.49)).toBe(2);
      expect(roundHalfUp(2.51)).toBe(3);
      expect(roundHalfUp('0.49999')).toBe(0);
    });

    it('handles negative values and avoids -0', () => {
      expect(roundHalfUp(-2.5)).toBe(-3);
      expect(roundHalfUp(-2.4)).toBe(-2);
      expect(Object.is(roundHalfUp(-0.4), 0)).toBe(true);
    });
  });

  describe('toMinorUnits and fromMinorUnits', () => {
    it('handles IDR with exponent 0', () => {
      expect(toMinorUnits(1500000, 'IDR')).toBe(1500000);
      expect(toMinorUnits('14715000', 'IDR')).toBe(14715000);
      expect(fromMinorUnits(14715000, 'IDR')).toBe(14715000);
    });

    it('handles USD/SGD/EUR/AUD with exponent 2 without float drift', () => {
      // 19.99 * 100 in JS floats is 1998.9999999999998; decimal.js-light keeps it exact
      expect(toMinorUnits(19.99, 'USD')).toBe(1999);
      expect(toMinorUnits('1.005', 'USD')).toBe(101);
      expect(toMinorUnits('1250.50', 'SGD')).toBe(125050);
      expect(toMinorUnits(0.1 + 0.2, 'EUR')).toBe(30);
      expect(fromMinorUnits(1999, 'USD')).toBe(19.99);
      expect(fromMinorUnits(125050, 'AUD')).toBe(1250.5);
    });

    it('returns 0 for empty string input', () => {
      expect(toMinorUnits('', 'IDR')).toBe(0);
      expect(toMinorUnits('   ', 'USD')).toBe(0);
    });
  });

  describe('formatMoney', () => {
    it('formats IDR in id and en locales', () => {
      expect(formatMoney(1250000, 'IDR', 'id')).toBe('Rp 1.250.000');
      expect(formatMoney(14715000, 'IDR', 'id')).toBe('Rp 14.715.000');
      expect(formatMoney(1250000, 'IDR', 'en')).toBe('Rp 1,250,000');
      expect(formatMoney(0, 'IDR', 'id')).toBe('Rp 0');
      expect(formatMoney(-270000, 'IDR', 'id')).toBe('-Rp 270.000');
    });

    it('formats non-IDR currencies with 2 decimals', () => {
      expect(formatMoney(125000, 'USD', 'en')).toBe('$1,250.00');
      expect(formatMoney(125000, 'SGD', 'en')).toBe('S$1,250.00');
      expect(formatMoney(125000, 'EUR', 'en')).toBe('€1,250.00');
      expect(formatMoney(125000, 'AUD', 'en')).toBe('A$1,250.00');
      expect(formatMoney(-1999, 'USD', 'en')).toBe('-$19.99');
      expect(formatMoney(125050, 'USD', 'id')).toBe('$1.250,50');
    });
  });

  describe('formatCompactMoney', () => {
    it('formats Indonesian compact notation (jt, M, rb)', () => {
      expect(formatCompactMoney(48200000, 'IDR', 'id')).toBe('Rp 48,2 jt');
      expect(formatCompactMoney(5000000, 'IDR', 'id')).toBe('Rp 5 jt');
      expect(formatCompactMoney(1500000000, 'IDR', 'id')).toBe('Rp 1,5 M');
      expect(formatCompactMoney(500000, 'IDR', 'id')).toBe('Rp 500 rb');
      expect(formatCompactMoney(750, 'IDR', 'id')).toBe('Rp 750');
    });

    it('formats English compact notation (K, M, B)', () => {
      expect(formatCompactMoney(48200000, 'IDR', 'en')).toBe('Rp 48.2M');
      expect(formatCompactMoney(1250000, 'USD', 'en')).toBe('$12.5K');
      expect(formatCompactMoney(120000000, 'USD', 'en')).toBe('$1.2M');
      expect(formatCompactMoney(4250, 'USD', 'en')).toBe('$42.50');
      expect(formatCompactMoney(-48200000, 'IDR', 'en')).toBe('-Rp 48.2M');
    });
  });
});
