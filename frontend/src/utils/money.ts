/**
 * Currency formatting helper for Sri Lankan Rupees in integer cents.
 * e.g. 175000 -> "Rs 1,750.00"
 */
export function formatRupees(cents: number): string {
  const isNegative = cents < 0
  const absCents = Math.abs(cents)
  const rupees = Math.floor(absCents / 100)
  const fraction = absCents % 100

  const formattedRupees = rupees.toLocaleString('en-US')
  const formattedFraction = fraction.toString().padStart(2, '0')

  const formatted = `Rs ${formattedRupees}.${formattedFraction}`
  return isNegative ? `-${formatted}` : formatted
}
