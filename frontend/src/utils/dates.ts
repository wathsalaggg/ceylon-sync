/**
 * Dates in the reader's language. Many browsers have no Sinhala or Tamil date data, so those two
 * use our own day and month names; other languages use the browser's Intl.
 */
const NAMES: Record<string, { days: string[]; months: string[] }> = {
  si: {
    days: ['ඉරිදා', 'සඳුදා', 'අඟහරුවාදා', 'බදාදා', 'බ්‍රහස්පතින්දා', 'සිකුරාදා', 'සෙනසුරාදා'],
    months: ['ජනවාරි', 'පෙබරවාරි', 'මාර්තු', 'අප්‍රේල්', 'මැයි', 'ජූනි', 'ජූලි', 'අගෝස්තු', 'සැප්තැම්බර්', 'ඔක්තෝබර්', 'නොවැම්බර්', 'දෙසැම්බර්'],
  },
  ta: {
    days: ['ஞாயிறு', 'திங்கள்', 'செவ்வாய்', 'புதன்', 'வியாழன்', 'வெள்ளி', 'சனி'],
    months: ['ஜனவரி', 'பிப்ரவரி', 'மார்ச்', 'ஏப்ரல்', 'மே', 'ஜூன்', 'ஜூலை', 'ஆகஸ்ட்', 'செப்டம்பர்', 'அக்டோபர்', 'நவம்பர்', 'டிசம்பர்'],
  },
}

/** "Thursday, 10 December" style: weekday, day and month. */
export function formatDayMonth(d: Date, lang: string): string {
  const n = NAMES[lang]
  if (n) return `${n.days[d.getDay()]}, ${n.months[d.getMonth()]} ${d.getDate()}`
  return new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }).format(d)
}

/** "December 2026" style: month and year. */
export function formatMonthYear(d: Date, lang: string): string {
  const n = NAMES[lang]
  if (n) return `${d.getFullYear()} ${n.months[d.getMonth()]}`
  return new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric' }).format(d)
}
