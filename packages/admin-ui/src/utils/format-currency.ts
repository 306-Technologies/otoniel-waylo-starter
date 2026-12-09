export const formatCurrency = (
  amount: number | null | undefined,
  currency: string,
  locale = "en-US",
) => {
  if (amount == null || Number.isNaN(amount)) {
    return "—";
  }

  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
  }).format(amount);
};
