/**
 * Auto Prestige's one set of finance sums, so every monthly figure on the site agrees (Habib 03/12/2026: leave the
 * rates, make the projections align). Basis: 8.9% APR (the site's example rate), 20% deposit over 60 months (Habib
 * 02/12/2026 for the car cards and car page). Used by the car cards, sold cars, the car page, the monthly price
 * filter, the car-page finance popup, the Codeweavers calculator defaults and the finance page example.
 */
export const FINANCE_ESTIMATE = { aprPercent: 8.9, depositShare: 0.2, months: 60 } as const

/** Monthly interest rate for an APR. APR is an annual compounded rate, so this is not simply APR / 12. */
export const monthlyRateFromApr = (aprPercent: number): number => Math.pow(1 + aprPercent / 100, 1 / 12) - 1

/** Fixed monthly repayment for an amount of credit. */
export function monthlyRepayment(credit: number, aprPercent: number, months: number): number {
  if (credit <= 0 || months <= 0) return 0
  const r = monthlyRateFromApr(aprPercent)
  if (r <= 0) return credit / months
  return (credit * r) / (1 - Math.pow(1 + r, -months))
}

/** The site's monthly estimate for a cash price (FINANCE_ESTIMATE basis). */
export function estimateMonthly(price: number): number {
  if (!price || price <= 0) return 0
  const { aprPercent, depositShare, months } = FINANCE_ESTIMATE
  return monthlyRepayment(price - price * depositShare, aprPercent, months)
}

/** Worked example on the FINANCE_ESTIMATE basis, rounded to pence the way a lender quotes it. */
export function financeExample(cashPrice: number) {
  const { aprPercent, depositShare, months } = FINANCE_ESTIMATE
  const deposit = Math.round(cashPrice * depositShare * 100) / 100
  const monthly = Math.round(monthlyRepayment(cashPrice - deposit, aprPercent, months) * 100) / 100
  return { cashPrice, deposit, months, monthly, totalPayable: Math.round((monthly * months + deposit) * 100) / 100, aprPercent }
}
