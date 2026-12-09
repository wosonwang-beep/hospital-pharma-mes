import {expect, it, vi} from 'vitest'

// Fixed API enum values only. No business record, result or signature is created.
it('shows execution and trace states before any production page has been loaded', async () => {
  vi.resetModules()
  const {display} = await import('./incomingModel')
  expect(['PENDING', 'READY', 'IN_PROGRESS', 'PAUSED', 'COMPLETED', 'CONFIRMED'].map(display))
    .toEqual(['待开始', '就绪', '执行中', '已暂停', '已完成', '已确认'])
  expect(['DIRECT', 'SUB_BATCH'].map(display)).toEqual(['直接执行', '子批执行'])
})

it('keeps the same state meaning when a production detail module loads later', async () => {
  vi.resetModules()
  const {display} = await import('./incomingModel')
  const codes = ['READY', 'PAUSED', 'CONFIRMED', 'VERIFIED', 'REVERSED', 'ALLOCATED', 'IN_PRODUCTION', 'MANUAL', 'DEVICE']
  const before = codes.map(display)
  await import('../production/productionModel')
  expect(codes.map(display)).toEqual(before)
})

it('distinguishes test completion from pass/release and preserves unknown/empty values', async () => {
  const {display} = await import('./incomingModel')
  expect(['TEST_COMPLETED', 'PASS', 'RELEASED'].map(display)).toEqual(['检验完成', '合格', '已放行'])
  expect(display('PENDING_EXTERNAL_REVIEW')).toBe('PENDING_EXTERNAL_REVIEW')
  expect([undefined, null, ''].map(display)).toEqual(['—', '—', '—'])
  expect([false, true, 0].map(display)).toEqual(['否', '是', '0'])
})
