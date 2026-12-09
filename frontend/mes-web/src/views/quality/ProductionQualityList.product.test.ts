import { cleanup, render, screen, waitFor } from '@testing-library/vue'
import { defineComponent, h, ref } from 'vue'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import ProductionQualityList from './ProductionQualityList.vue'
import { clearReferenceCache } from '../master/referenceCache'

// Field-only read projections observed from DEV GETs on 2026-12-03.
// These are not created plans, approval evidence, or a production scenario fixture.
const products: Record<string, { productName: string }> = {
  '1': { productName: '氯化钾溶液' }, '2': { productName: '喉咽茶合剂' }
}
const projections = [{ id: '666', productId: '2' }, { id: '636', productId: '1' }, { id: '635', productId: '1' }]
const mocks = vi.hoisted(() => ({ api: vi.fn(), canViewProduct: true, failProduct: false }))
vi.mock('../../api/http', () => ({ api: (...args: unknown[]) => mocks.api(...args) }))
vi.mock('../../stores/auth', () => ({ useAuthStore: () => ({ can: (permission: string) => permission === 'master:product:view' && mocks.canViewProduct }) }))
vi.mock('../../api/controlled', () => ({ useControlledRequest: () => ({ busy: ref(false), error: ref(''), failure: vi.fn() }) }))
vi.mock('vue-router', () => ({ useRoute: () => ({ meta: { resource: 'production-plans' }, query: {} }), useRouter: () => ({ push: vi.fn() }) }))
const Table = defineComponent({
  props: ['columns', 'dataSource'],
  setup(props, { slots }) {
    return () => h('table', [
      h('thead', [h('tr', props.columns.map((column: { title: string }) => h('th', column.title)))]),
      h('tbody', (props.dataSource ?? []).map((record: unknown) => h('tr', [h('td', slots.bodyCell?.({ column: { key: 'productId' }, record }))])))
    ])
  }
})
const options = { global: { stubs: {
  'a-table': Table, 'a-card': { template: '<section><slot /></section>' },
  IncomingReferencePicker: true, 'a-select': true, 'a-select-option': true,
  'a-space': true, 'a-button': true, 'a-alert': true
} } }
beforeEach(() => {
  vi.clearAllMocks(); clearReferenceCache(); mocks.canViewProduct = true; mocks.failProduct = false
  mocks.api.mockImplementation(async ({ url }: { url: string }) => {
    if (url === '/quality/production-plans') return { items: projections, total: 3, page: 0, size: 20 }
    if (url.startsWith('/products/')) {
      if (mocks.failProduct) throw new Error('Product read unavailable')
      return products[url.split('/').pop()!]
    }
    throw new Error(`Unexpected read: ${url}`)
  })
})
afterEach(cleanup)

test('labels the existing product column in Chinese', () => {
  render(ProductionQualityList, options)
  expect(screen.getByRole('columnheader', { name: '产品' })).toBeTruthy()
  expect(screen.queryByRole('columnheader', { name: 'productId' })).toBeNull()
})
test('resolves actual product names and coalesces repeated references', async () => {
  render(ProductionQualityList, options)
  expect(await screen.findByText('喉咽茶合剂')).toBeTruthy()
  expect(await screen.findAllByText('氯化钾溶液')).toHaveLength(2)
  expect(mocks.api.mock.calls.filter(([r]) => r.url === '/products/1')).toHaveLength(1)
  expect(mocks.api.mock.calls.filter(([r]) => r.url === '/products/2')).toHaveLength(1)
  expect(mocks.api.mock.calls.every(([r]) => !r.method || r.method === 'GET')).toBe(true)
})
test('does not read product names without product view permission', async () => {
  mocks.canViewProduct = false
  render(ProductionQualityList, options)
  expect(await screen.findByText('来源引用 2')).toBeTruthy()
  expect(mocks.api.mock.calls.some(([r]) => r.url.startsWith('/products/'))).toBe(false)
  expect(screen.queryByText('喉咽茶合剂')).toBeNull()
})
test('preserves the shared source reference fallback on read failure', async () => {
  mocks.failProduct = true
  render(ProductionQualityList, options)
  await waitFor(() => expect(mocks.api.mock.calls.some(([r]) => r.url === '/products/2')).toBe(true))
  expect(screen.getByText('来源引用 2')).toBeTruthy()
  expect(screen.queryByText('喉咽茶合剂')).toBeNull()
})
test('an absent reference shows a dash without a lookup', async () => {
  mocks.api.mockResolvedValue({ items: [{ id: '666', productId: null }], total: 1, page: 0, size: 20 })
  render(ProductionQualityList, options)
  expect(await screen.findByText('—')).toBeTruthy()
  expect(mocks.api.mock.calls.some(([r]) => r.url.startsWith('/products/'))).toBe(false)
})
