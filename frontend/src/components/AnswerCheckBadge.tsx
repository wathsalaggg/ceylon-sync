import { useTranslation } from 'react-i18next'
import { Icon } from './kit/icons'

/**
 * Small badge under an estate-agent answer. Green when code found every number of the
 * answer in the tool results; amber when it could not (the answer was replaced by a safe
 * message). Nothing when there was nothing to check (no tools, no numbers).
 */
export function AnswerCheckBadge({
  verified,
  usedTools,
  large = false,
}: {
  verified: boolean | undefined
  usedTools: boolean
  large?: boolean
}) {
  const { t } = useTranslation()
  if (verified === undefined || (verified && !usedTools)) return null
  const size = large ? 'text-lg px-4 py-2 gap-2' : 'text-sm px-3 py-1.5 gap-1.5'
  return verified ? (
    <p className={`inline-flex items-center rounded-full bg-tea-2 text-tea font-semibold ${size}`}>
      <Icon name="check" size={large ? 20 : 16} strokeWidth={2.6} className="shrink-0" />
      {t('talk.checkedBadge')}
    </p>
  ) : (
    <p role="status" className={`inline-flex items-center rounded-full bg-amber-2 text-amber font-semibold ${size}`}>
      <Icon name="warning" size={large ? 20 : 16} strokeWidth={2.6} className="shrink-0" />
      {t('talk.uncheckedBadge')}
    </p>
  )
}
