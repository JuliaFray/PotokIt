import type { Mixed } from '../types/general.types';

/** Formats a numeric-like amount as Russian rubles. */
export const convertCurrency = (amount: Mixed) => new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB' }).format(+amount);
