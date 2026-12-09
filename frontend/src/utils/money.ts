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

/**
 * Amount in words-friendly form for text-to-speech, e.g. 2398050 -> "රුපියල් 23,980.50".
 * Exact (no rounding): cents are spoken only when they are not zero.
 */
export function spokenRupees(cents: number, rupeesWord: string): string {
  const abs = Math.abs(Math.round(cents))
  const rupees = Math.floor(abs / 100).toLocaleString('en-US')
  const rest = abs % 100
  const amount = rest ? `${rupees}.${rest.toString().padStart(2, '0')}` : rupees
  return `${cents < 0 ? '-' : ''}${rupeesWord} ${amount}`
}

/** Split integer cents into display parts for big readouts: 39284900 -> { sign: '', rupees: '392,849', cents: '00' }. */
export function rupeeParts(cents: number): { sign: string; rupees: string; cents: string } {
  const abs = Math.abs(Math.round(cents))
  return {
    sign: cents < 0 ? '-' : '',
    rupees: Math.floor(abs / 100).toLocaleString('en-US'),
    cents: (abs % 100).toString().padStart(2, '0'),
  }
}
