import type { Mixed } from '../types/general.types';

export const convertCurrency = (amount: Mixed) => {
  return new Intl.NumberFormat('ru-RU', {
    style: 'currency',
    currency: 'RUB',
  }).format(+amount);
};
