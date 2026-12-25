const formatter = new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'USD' });
export const formatCurrency = (cents: number) => formatter.format(cents / 100);
