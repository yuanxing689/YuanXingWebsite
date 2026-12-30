import { getMessages } from '../../i18n/messages.js'

export function getGameStatusLabel(status, locale = 'root') {
  const labels = getMessages(locale).gameStatus
  return labels[status] || status || labels.unknown
}
