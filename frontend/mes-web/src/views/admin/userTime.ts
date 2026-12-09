const hasOffset = /(?:Z|[+-]\d{2}:\d{2})$/i
const localTimestamp = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}:\d{2}:\d{2})(?:\.\d+)?$/

function displayInstant(value: string) {
  return new Date(value).toLocaleString('zh-CN', { hour12: false })
}

// Security events are stored as UTC LocalDateTime by SystemIdentityDirectory.
export function displayLoginTime(value?: string | null) {
  return value ? displayInstant(hasOffset.test(value) ? value : `${value}Z`) : '从未登录'
}

// sys_user.updated_at comes from database CURRENT_TIMESTAMP, not the UTC event clock.
// Preserve a zone-less database wall clock without inventing a timezone conversion.
export function displayUserUpdateTime(value: string) {
  const local = localTimestamp.exec(value)
  if (local) return `${local[1]}/${Number(local[2])}/${Number(local[3])} ${local[4]}`
  return displayInstant(value)
}
