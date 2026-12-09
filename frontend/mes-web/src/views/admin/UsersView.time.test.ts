import { cleanup, render, screen } from '@testing-library/vue'
import { defineComponent, h } from 'vue'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import UsersView from './UsersView.vue'

// Technical timestamp projection from the read-only 2026-12-03 API observation.
// No business fixture, persistent record, or quality evidence is created.
const mocks = vi.hoisted(() => ({ api: vi.fn(), replace: vi.fn() }))
vi.mock('../../stores/auth', () => ({ useAuthStore: () => ({ can: () => false }) }))
vi.mock('../../api/http', () => ({ api: (...args: unknown[]) => mocks.api(...args), errorMessage: () => '读取失败' }))
vi.mock('vue-router', () => ({ useRoute: () => ({ query: {} }), useRouter: () => ({ replace: mocks.replace }) }))
const Table = defineComponent({
  props: ['dataSource'],
  setup(props, { slots }) {
    return () => h('div', (props.dataSource ?? []).flatMap((record: unknown) =>
      ['lastLogin', 'updatedAt'].map(key => h('span', slots.bodyCell?.({ column: { key }, record })))))
  }
})
const options = { global: { stubs: {
  'a-table': Table, 'a-card': { template: '<section><slot /></section>' },
  'a-input': true, 'a-select': true, 'a-select-option': true, 'a-space': true,
  'a-button': true, 'a-pagination': true, 'a-alert': true, 'a-tag': true
} } }
function response(lastLoginAt: string | null, updatedAt: string) {
  mocks.api.mockResolvedValue({ items: [{ id: '11556', lastLoginAt, updatedAt }], total: 1, page: 0, size: 20 })
}
beforeEach(() => { vi.clearAllMocks() })
afterEach(cleanup)

test('UTC login and database local update retain their distinct source semantics', async () => {
  response('2026-12-03T08:25:59.350022', '2026-12-03T16:25:59.585586')
  render(UsersView, options)
  expect(await screen.findAllByText('2026/12/3 16:25:59')).toHaveLength(2)
})
test('explicit UTC values remain valid', async () => {
  response('2026-12-03T08:25:59Z', '2026-12-03T08:25:59Z')
  render(UsersView, options)
  expect(await screen.findAllByText('2026/12/3 16:25:59')).toHaveLength(2)
})
test('explicit offset values are not given an extra UTC suffix', async () => {
  response('2026-12-03T16:25:59+08:00', '2026-12-03T16:25:59+08:00')
  render(UsersView, options)
  expect(await screen.findAllByText('2026/12/3 16:25:59')).toHaveLength(2)
})
test('no login retains the existing empty message', async () => {
  response(null, '2026-12-03T16:25:59.585586')
  render(UsersView, options)
  expect(await screen.findByText('从未登录')).toBeTruthy()
  expect(await screen.findByText('2026/12/3 16:25:59')).toBeTruthy()
})
test('a local year-end timestamp does not shift to the next calendar year', async () => {
  response(null, '2026-12-31T23:55:00')
  render(UsersView, options)
  expect(await screen.findByText('2026/12/31 23:55:00')).toBeTruthy()
})
