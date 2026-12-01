export const DEFAULT_CURRENCY_CODE = 'INR';
export const DEFAULT_CURRENCY_SYMBOL = '₹';
export const STANDARD_SHIPPING_FEE_INR = 199;

export function formatCurrency(
  amount: number,
  currencySymbol: string = DEFAULT_CURRENCY_SYMBOL,
  currencyCode: string = DEFAULT_CURRENCY_CODE,
  decimals: number = 2
): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  const isInr =
    currencyCode.toUpperCase() === 'INR' || currencySymbol.trim() === '₹';
  const locale = isInr ? 'en-IN' : 'en-US';
  const formatted = safeAmount.toLocaleString(locale, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  return `${currencySymbol}${formatted}`;
}
