export type CurrencyCode =
  | "EUR" | "USD" | "GBP" | "XOF" | "XAF" | "KMF" | "MAD" | "NGN" | "KES" | "ZAR" | "CAD";

// Fixed rates: 1 EUR = X CURRENCY (demo only — no live FX)
export const RATES: Record<CurrencyCode, number> = {
  EUR: 1,
  USD: 1.08,
  GBP: 0.85,
  XOF: 655.957,
  XAF: 655.957,
  KMF: 491.97,
  MAD: 10.8,
  NGN: 1680,
  KES: 140,
  ZAR: 20.4,
  CAD: 1.47,
};

export const CURRENCY_LABELS: Record<CurrencyCode, string> = {
  EUR: "Euro (€)",
  USD: "Dollar US ($)",
  GBP: "Livre (£)",
  XOF: "Franc CFA Ouest (CFA)",
  XAF: "Franc CFA Centre (FCFA)",
  KMF: "Franc Comores (KMF)",
  MAD: "Dirham (MAD)",
  NGN: "Naira (₦)",
  KES: "Shilling Kenya (KSh)",
  ZAR: "Rand (R)",
  CAD: "Dollar Canadien (C$)",
};

export const CURRENCY_SYMBOL: Record<CurrencyCode, string> = {
  EUR: "€",
  USD: "$",
  GBP: "£",
  XOF: "CFA",
  XAF: "FCFA",
  KMF: "KMF",
  MAD: "MAD",
  NGN: "₦",
  KES: "KSh",
  ZAR: "R",
  CAD: "C$",
};

export function convert(amount: number, from: CurrencyCode, to: CurrencyCode): number {
  if (from === to) return amount;
  const eur = amount / RATES[from];
  return eur * RATES[to];
}

export function format(amount: number, currency: CurrencyCode): string {
  const noDecimals = ["XOF", "XAF", "KMF", "NGN", "KES"].includes(currency);
  const v = noDecimals ? Math.round(amount) : Math.round(amount * 100) / 100;
  const sym = CURRENCY_SYMBOL[currency];
  if (currency === "EUR" || currency === "GBP") return `${v} ${sym}`;
  if (["USD", "CAD"].includes(currency)) return `${sym}${v}`;
  return `${v} ${sym}`;
}

export const ALL_CURRENCIES: CurrencyCode[] = [
  "EUR", "USD", "GBP", "XOF", "XAF", "KMF", "MAD", "NGN", "KES", "ZAR", "CAD",
];