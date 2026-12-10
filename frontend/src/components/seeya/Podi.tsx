import { useTranslation } from 'react-i18next'
import { useAnySpeaking, useSpeak } from '../../hooks/useSpeak'
import { useLang } from '../../hooks/useLang'
import { setMascotMood, useMascotMood, type MascotMood } from '../../hooks/useMascot'

const INK = '#1f4d36'

/**
 * Podi (පොඩී / பொடி): a little tea bud with leaf arms and a saffron plucker's scarf.
 * Podi talks while the app reads aloud, thinks while it works, cheers when a job is done and
 * looks worried when something needs a person. Tapping Podi plays a short spoken help line.
 */
export function Podi({ size = 140, mood: forced, className = '' }: { size?: number; mood?: MascotMood; className?: string }) {
  const { t } = useTranslation()
  const lang = useLang()
  const storeMood = useMascotMood()
  const speakingAnywhere = useAnySpeaking()
  const { speak, stop, speaking } = useSpeak()
  const mood = forced ?? storeMood
  const talking = speakingAnywhere
  const state = talking ? 'talk' : mood

  const onTap = () => {
    if (speaking) return stop()
    setMascotMood('wave', 2600)
    void speak(t('seeya.podiHello'), lang)
  }

  return (
    <button
      type="button"
      onClick={onTap}
      aria-label={t('seeya.podiLabel')}
      className={`podi podi-${state} shrink-0 rounded-full outline-none focus-visible:ring-4 focus-visible:ring-hill-tea/40 ${className}`}
      style={{ width: size, height: size * 1.12 }}
    >
      <svg viewBox="0 0 120 134" width="100%" height="100%" aria-hidden="true" overflow="visible">
        {/* ground shadow */}
        <ellipse className="podi-shadow" cx="60" cy="128" rx="26" ry="4.5" fill="rgb(60 45 20 / .18)" />

        <g className="podi-body">
          {/* feet */}
          <ellipse cx="49" cy="121" rx="8" ry="4.5" fill="#5f9a48" stroke={INK} strokeWidth="2.5" />
          <ellipse cx="71" cy="121" rx="8" ry="4.5" fill="#5f9a48" stroke={INK} strokeWidth="2.5" />

          {/* left leaf arm */}
          <g className="podi-arm-l">
            <path d="M34 84 C 16 80, 8 68, 10 56 C 22 58, 32 68, 36 80 Z" fill="#6fae52" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
            <path d="M34 82 C 26 74, 18 66, 12 58" fill="none" stroke={INK} strokeWidth="1.4" strokeLinecap="round" opacity=".55" />
          </g>
          {/* right leaf arm (the waving one) */}
          <g className="podi-arm-r">
            <path d="M86 84 C 104 80, 112 68, 110 56 C 98 58, 88 68, 84 80 Z" fill="#6fae52" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
            <path d="M86 82 C 94 74, 102 66, 108 58" fill="none" stroke={INK} strokeWidth="1.4" strokeLinecap="round" opacity=".55" />
          </g>

          {/* bud body */}
          <path
            d="M60 18 C 82 30, 94 56, 92 82 C 90 104, 76 118, 60 118 C 44 118, 30 104, 28 82 C 26 56, 38 30, 60 18 Z"
            fill="#8fc96c"
            stroke={INK}
            strokeWidth="3"
            strokeLinejoin="round"
          />
          {/* soft highlight and the bud's centre vein */}
          <path d="M44 46 C 40 56, 38 66, 39 76" fill="none" stroke="#c4e6a5" strokeWidth="5" strokeLinecap="round" opacity=".8" />
          <path d="M60 22 C 62 40, 62 56, 60 66" fill="none" stroke={INK} strokeWidth="1.5" strokeLinecap="round" opacity=".35" />
          {/* curled tip */}
          <path d="M60 18 C 58 10, 64 4, 70 7 C 74 9, 72 15, 67 14" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" />

          {/* saffron plucker's scarf */}
          <path d="M30 92 C 44 99, 76 99, 90 92 L 91 101 C 76 108, 44 108, 29 101 Z" fill="#e0a23a" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
          <path className="podi-scarf-tail" d="M80 101 C 86 108, 86 114, 82 118 C 79 112, 76 108, 74 103 Z" fill="#cf8a22" stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />

          {/* face */}
          <g className="podi-face">
            <g className="podi-brows" opacity="0">
              <path d="M44 62 L 53 65" stroke={INK} strokeWidth="2.5" strokeLinecap="round" />
              <path d="M76 62 L 67 65" stroke={INK} strokeWidth="2.5" strokeLinecap="round" />
            </g>
            <g className="podi-eyes">
              <ellipse cx="50" cy="72" rx="4.2" ry="5" fill={INK} />
              <ellipse cx="70" cy="72" rx="4.2" ry="5" fill={INK} />
              <circle cx="51.4" cy="70.2" r="1.4" fill="#fff" />
              <circle cx="71.4" cy="70.2" r="1.4" fill="#fff" />
            </g>
            <ellipse cx="42" cy="81" rx="5" ry="3" fill="#e98f84" opacity=".55" />
            <ellipse cx="78" cy="81" rx="5" ry="3" fill="#e98f84" opacity=".55" />

            {/* mouths: one shows per mood */}
            <path className="podi-mouth podi-mouth-smile" d="M53 82 C 56 87, 64 87, 67 82" fill="none" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
            <ellipse className="podi-mouth podi-mouth-talk" cx="60" cy="84" rx="4.5" ry="4" fill="#7a2e22" stroke={INK} strokeWidth="2" />
            <path className="podi-mouth podi-mouth-cheer" d="M52 81 C 54 91, 66 91, 68 81 Z" fill="#7a2e22" stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
            <path className="podi-mouth podi-mouth-worried" d="M54 86 C 57 82, 63 82, 66 86" fill="none" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
            <circle className="podi-mouth podi-mouth-think" cx="62" cy="84" r="2.6" fill="none" stroke={INK} strokeWidth="2.2" />
          </g>
        </g>

        {/* thinking dots */}
        <g className="podi-dots" fill={INK}>
          <circle cx="96" cy="30" r="3" />
          <circle cx="104" cy="20" r="3.6" />
          <circle cx="113" cy="9" r="4.2" />
        </g>
        {/* cheer sparkles */}
        <g className="podi-sparkle" stroke="#cf8a22" strokeWidth="3" strokeLinecap="round">
          <path d="M14 30 L 14 40 M9 35 L 19 35" />
          <path d="M104 34 L 104 42 M100 38 L 108 38" />
          <path d="M24 12 L 24 18 M21 15 L 27 15" />
        </g>
      </svg>
    </button>
  )
}
