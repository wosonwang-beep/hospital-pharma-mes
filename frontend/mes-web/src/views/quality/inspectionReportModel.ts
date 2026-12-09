export interface InspectionReportItemRow {
 id: string
 group?: string | null
 name: string
 standard: string
 result: string
 conclusion?: string | null
}

export interface InspectionReportSection {
 name: string | null
 items: InspectionReportItemRow[]
}

export const CANONICAL_REPORT_GROUPS = ['性状', '鉴别', '检查'] as const

/**
 * Group report rows strictly by persisted `itemGroup` from the frozen QC standard snapshot.
 * Never infers or fabricates group names from item names.
 */
export function groupReportItems(items: InspectionReportItemRow[]): InspectionReportSection[] {
 if (!items.length) return []
 const normalized = items.map(item => ({
  ...item,
  group: item.group?.trim() || null
 }))
 const grouped = new Map<string, InspectionReportItemRow[]>()
 const ungrouped: InspectionReportItemRow[] = []
 for (const item of normalized) {
  if (item.group) {
   const list = grouped.get(item.group) ?? []
   list.push(item)
   grouped.set(item.group, list)
  } else {
   ungrouped.push(item)
  }
 }
 if (!grouped.size) {
  return [{ name: null, items: ungrouped }]
 }
 const sections: InspectionReportSection[] = []
 for (const canonical of CANONICAL_REPORT_GROUPS) {
  const rows = grouped.get(canonical)
  if (rows?.length) {
   sections.push({ name: canonical, items: rows })
   grouped.delete(canonical)
  }
 }
 for (const [name, rows] of grouped.entries()) {
  sections.push({ name, items: rows })
 }
 if (ungrouped.length) {
  sections.push({ name: null, items: ungrouped })
 }
 return sections
}

export function formatReportDate(value: unknown): string {
 if (value == null || value === '') return '—'
 const raw = String(value).trim()
 if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw
 const date = new Date(raw)
 if (Number.isNaN(date.getTime())) return raw
 const parts = new Intl.DateTimeFormat('zh-CN', {
  timeZone: 'Asia/Shanghai',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit'
 }).formatToParts(date)
 const year = parts.find(p => p.type === 'year')?.value
 const month = parts.find(p => p.type === 'month')?.value
 const day = parts.find(p => p.type === 'day')?.value
 return year && month && day ? `${year}-${month}-${day}` : raw
}

export function formatResultWithUnit(value: unknown, unit?: unknown): string {
 if (value == null || value === '') return '—'
 const text = String(value).trim()
 if (!text) return '—'
 const unitText = unit == null ? '' : String(unit).trim()
 if (!unitText || unitText === '—' || unitText === '关联信息暂不可读取' || unitText === '暂无可读单位') {
  return text
 }
 return `${text} ${unitText}`
}

export function formatReportConclusion(overall: unknown): string {
 if (overall === 'PASS') return '本品按上述检验依据检验，结果符合规定。'
 if (overall === 'FAIL') return '本品按上述检验依据检验，结果不符合规定。'
 return '检验结果尚未形成最终综合判定。'
}

export function normalizeNumericDisplay(value: unknown): string {
 if (value == null || value === '') return ''
 const raw = String(value).trim()
 return /^-?\d+(?:\.\d+)?$/.test(raw) ? raw.replace(/(\.\d*?[1-9])0+$|\.0+$/, '$1') : raw
}
