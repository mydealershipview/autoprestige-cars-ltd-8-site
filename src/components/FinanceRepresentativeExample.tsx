import { FINANCE_ESTIMATE, financeExample, monthlyRateFromApr } from '@/utilities/financeEstimate'

const gbp = (n: number) =>
  new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP', minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n)

const EXAMPLE = financeExample(20995)
/** Fixed yearly interest rate behind the APR (monthly rate x 12), e.g. 8.56% for 8.9% APR. */
const FIXED_RATE = (monthlyRateFromApr(FINANCE_ESTIMATE.aprPercent) * 12 * 100).toFixed(2)

/**
 * The all-cars and sold-cars representative example, worked out by the same sums as every monthly figure on the
 * site (utilities/financeEstimate.ts), so the text can't drift from the cards again.
 */
export default function FinanceRepresentativeExample() {
  const credit = EXAMPLE.cashPrice - EXAMPLE.deposit
  return (
    <>
      Finance Product Type: Hire Purchase. The fixed interest rate of {FIXED_RATE}% is applied to a total credit amount of{' '}
      {gbp(credit)} for a duration of {EXAMPLE.months} months. The cash price of the vehicle is {gbp(EXAMPLE.cashPrice)}, and a
      deposit of {gbp(EXAMPLE.deposit)} is required. The total amount to be paid over the term of the agreement is{' '}
      {gbp(EXAMPLE.totalPayable)}, with monthly repayments of {gbp(EXAMPLE.monthly)}. The Representative APR of{' '}
      {EXAMPLE.aprPercent}% represents the overall cost of borrowing, including any additional charges.
    </>
  )
}
