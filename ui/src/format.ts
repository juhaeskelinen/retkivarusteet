import { locale } from './model.ts';

export const integers = new Intl.NumberFormat(locale);
export const grams = new Intl.NumberFormat(locale, { style: 'unit', unit: 'gram' });
export const kilograms = new Intl.NumberFormat(locale, {
  style: 'unit',
  unit: 'kilogram',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
export const euros = new Intl.NumberFormat(locale, { style: 'currency', currency: 'EUR' });
