/**
 * Ceylon Sync's own line icons (drawn for this project, no icon library).
 * 24px grid, 2px stroke, currentColor, so they match the ink and stencil look
 * and render the same on every phone (unlike emoji).
 */
import type { ReactNode, SVGProps } from 'react'

export type IconName =
  | 'camera'
  | 'book'
  | 'payslip'
  | 'mic'
  | 'chart'
  | 'tea'
  | 'cinnamon'
  | 'factory'
  | 'speaker'
  | 'back'
  | 'check'
  | 'cross'
  | 'scale'
  | 'cog'
  | 'warning'
  | 'stop'
  | 'wait'
  | 'question'
  | 'users'
  | 'upload'
  | 'play'
  | 'moneyIn'
  | 'moneyOut'
  | 'coins'
  | 'trend'
  | 'note'
  | 'ledger'
  | 'absent'
  | 'keyboard'

const PATHS: Record<IconName, ReactNode> = {
  camera: (
    <>
      <path d="M3 8.5A1.5 1.5 0 0 1 4.5 7h2.8l1.5-2.2h6.4L16.7 7h2.8A1.5 1.5 0 0 1 21 8.5v9A1.5 1.5 0 0 1 19.5 19h-15A1.5 1.5 0 0 1 3 17.5z" />
      <circle cx="12" cy="13" r="3.6" />
      <path d="M17.5 10h.01" />
    </>
  ),
  book: (
    <>
      <path d="M4 5.5C4 4.7 4.7 4 5.5 4H11v15H5.5A1.5 1.5 0 0 0 4 20.5z" />
      <path d="M20 5.5c0-.8-.7-1.5-1.5-1.5H13v15h5.5c.8 0 1.5.7 1.5 1.5z" />
      <path d="M6.5 8h2.5M6.5 11h2.5M15.5 8h2M15.5 11h2M15.5 14h2" />
    </>
  ),
  payslip: (
    <>
      <path d="M6 3h12v18l-2-1.4-2 1.4-2-1.4-2 1.4-2-1.4L6 21z" />
      <path d="M9 7.5h6M9 11h6M9 14.5h3.5" />
    </>
  ),
  mic: (
    <>
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7" />
    </>
  ),
  chart: (
    <>
      <path d="M3.5 20.5h17" />
      <path d="M6 20.5v-6M10.5 20.5V9M15 20.5v-8M19.5 20.5V5" />
    </>
  ),
  tea: (
    <>
      <path d="M5 19C5 10 10.5 4.5 20 4c-.4 9.5-6 15-15 15z" />
      <path d="M5 19c3.5-3.5 6.5-6.8 9.5-10.5" />
      <path d="M9 15.2l-.4-3.2M11.8 12.3l-.2-3" />
    </>
  ),
  cinnamon: (
    <>
      <path d="M4 15.5 15.5 4a2.6 2.6 0 0 1 3.7 3.7L7.7 19.2" />
      <path d="M7.7 19.2A2.6 2.6 0 1 1 4 15.5" />
      <path d="M6.6 16.6a1 1 0 0 0 1.4 1.4" />
      <path d="M10 13.4 16.2 7.2M12.2 15l4.6-4.6" />
    </>
  ),
  factory: (
    <>
      <path d="M3 20.5V11l5 3.2V11l5 3.2V6.5h3l.8-3h2l.7 3H21v14z" />
      <path d="M7 17.5h2M11.5 17.5h2M16 17.5h2" />
    </>
  ),
  speaker: (
    <>
      <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" />
      <path d="M15.5 9a4.2 4.2 0 0 1 0 6M18.2 6.5a7.8 7.8 0 0 1 0 11" />
    </>
  ),
  back: <path d="M14.5 5.5 8 12l6.5 6.5M8.5 12H20" />,
  check: <path d="m4.5 12.5 5 5 10-11" />,
  cross: <path d="M6 6l12 12M18 6 6 18" />,
  scale: (
    <>
      <path d="M4 20.5h16l-1.5-8.5h-13z" />
      <path d="M12 12V8.5M7.5 8.5h9M9 4.5h6v4H9z" />
      <path d="M10 16.5h4" />
    </>
  ),
  cog: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7" />
    </>
  ),
  warning: (
    <>
      <path d="M12 3.5 21.5 20h-19z" />
      <path d="M12 9.5v5M12 17.2v.3" />
    </>
  ),
  stop: <rect x="6" y="6" width="12" height="12" rx="1" />,
  wait: (
    <>
      <path d="M7 3.5h10M7 20.5h10" />
      <path d="M8 3.5c0 4.5 4 5.5 4 8.5s-4 4-4 8.5M16 3.5c0 4.5-4 5.5-4 8.5s4 4 4 8.5" />
    </>
  ),
  question: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M9.5 9.5a2.6 2.6 0 0 1 5 .9c0 1.7-2.5 2.2-2.5 4M12 17.2v.3" />
    </>
  ),
  users: (
    <>
      <circle cx="9" cy="8" r="3.2" />
      <path d="M3 20c.4-3.4 2.8-5.5 6-5.5s5.6 2.1 6 5.5" />
      <path d="M16 5.2a3 3 0 0 1 0 5.6M18 14.8c1.8.7 2.8 2.5 3 5.2" />
    </>
  ),
  upload: (
    <>
      <path d="M12 15.5V4M7 8.5l5-5 5 5" />
      <path d="M4 14.5v5h16v-5" />
    </>
  ),
  play: <path d="M7.5 5v14l11-7z" />,
  moneyIn: (
    <>
      <path d="M12 3.5v11M7.5 10l4.5 4.5 4.5-4.5" />
      <path d="M4 19.5h16" />
    </>
  ),
  moneyOut: (
    <>
      <path d="M12 15V4M7.5 8.5 12 4l4.5 4.5" />
      <path d="M4 19.5h16" />
    </>
  ),
  coins: (
    <>
      <ellipse cx="10" cy="7" rx="6" ry="2.6" />
      <path d="M4 7v4c0 1.4 2.7 2.6 6 2.6s6-1.2 6-2.6V7" />
      <path d="M8 16.4c.6.1 1.3.2 2 .2 3.3 0 6-1.2 6-2.6" />
      <path d="M14.5 13.6c.5-.1 1-.1 1.5-.1 2.8 0 5 1 5 2.3v3c0 1.3-2.2 2.3-5 2.3s-5-1-5-2.3v-1.2" />
    </>
  ),
  trend: (
    <>
      <path d="M3.5 17.5 9 12l3.5 3.5 8-8" />
      <path d="M15.5 7.5h5v5" />
      <path d="M3.5 21h17" strokeDasharray="2 2.5" />
    </>
  ),
  note: (
    <>
      <path d="M5 3.5h10.5L19 7v13.5H5z" />
      <path d="M15 3.5V7.5h4M8 11h8M8 14.5h8M8 18h5" />
    </>
  ),
  ledger: (
    <>
      <rect x="3.5" y="3.5" width="17" height="17" rx="1" />
      <path d="M8 3.5v17M3.5 8.5h17M3.5 13h17M3.5 17h17" />
    </>
  ),
  absent: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M6 6l12 12" />
    </>
  ),
  keyboard: (
    <>
      <rect x="2.5" y="6" width="19" height="12" rx="1.5" />
      <path d="M6 9.5h.01M9.5 9.5h.01M13 9.5h.01M16.5 9.5h.01M6 13h.01M18 13h.01M8.5 14.5h7" />
    </>
  ),
}

export function Icon({
  name,
  size = 24,
  strokeWidth = 2,
  className,
  ...rest
}: { name: IconName; size?: number; strokeWidth?: number } & SVGProps<SVGSVGElement>) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={className}
      {...rest}
    >
      {PATHS[name]}
    </svg>
  )
}

/**
 * The Ceylon Sync mark: a tea leaf on a ledger tile whose vein is a tick,
 * because the product checks the book and the pay.
 */
export function LogoMark({ size = 40, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" focusable="false" className={className}>
      <rect x="2" y="2" width="44" height="44" rx="4" fill="#1c1b17" />
      <rect x="2" y="2" width="44" height="44" rx="4" fill="none" stroke="#f4b400" strokeWidth="2" strokeDasharray="4 3" opacity="0.55" />
      <path d="M11 37c0-15 9-24 26-26-1 17-11 26-26 26z" fill="#2e6a3a" />
      <path d="m15.5 26.5 6 6L35 15" fill="none" stroke="#f3eee2" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
