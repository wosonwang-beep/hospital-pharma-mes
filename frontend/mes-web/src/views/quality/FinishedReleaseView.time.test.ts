import {afterEach, beforeEach, expect, it, vi} from 'vitest'
import {defineComponent, h, nextTick} from 'vue'
import {mount, flushPromises} from '@vue/test-utils'
import FinishedReleaseView from './FinishedReleaseView.vue'

vi.mock('vue-router', () => ({
  useRoute: () => ({params: {id: '655'}, meta: {mode: 'view'}, fullPath: '/qa/batches/655'}),
  useRouter: () => ({push: vi.fn()})
}))
vi.mock('../../stores/auth', () => ({useAuthStore: () => ({can: () => false, identity: null})}))
vi.mock('../../api/http', () => ({
  api: () => Promise.reject(new Error('未加载业务记录')),
  errorMessage: (error: Error) => error.message,
  idempotencyKey: () => 'qa-time-projection', http: {}
}))

// These are timestamp/foreign-key projection fragments, not business fixtures or
// claims of an actual QA decision/archive. No record, signature or reading is created.
// The real API emits UTC instants (IncomingStore.view / EbrArchiveService.bean).
const Table = defineComponent({
  props: ['dataSource', 'columns'],
  setup(props, {slots}) {
    return () => h('table', (props.dataSource ?? []).map((record: unknown) =>
      h('tr', props.columns.filter((column: any) =>
        ['generatedAt', 'releaseDecisionId'].includes(column.dataIndex)).map((column: any) =>
        h('td', {'data-field': column.dataIndex}, slots.bodyCell?.({record, column}))))))
  }
})
let wrapper: ReturnType<typeof mount>
beforeEach(async () => {
  wrapper = mount(FinishedReleaseView, {shallow: true, global: {stubs: {
    ACard: {template: '<section><slot /></section>'}, ATable: Table,
    ReadReference: true, IncomingFacts: true, AButton: true, ASpace: true, ATag: true,
    AAlert: true, AModal: true, ADescriptions: true, ADescriptionsItem: true, AProgress: true
  }}})
  await flushPromises()
})
afterEach(() => wrapper.unmount())

async function showProjection(generatedAt: string | null, decisionAt: string | null, linked = true) {
  const projection = {
    batch: {}, forms: [], qcTests: [], balances: [], deviations: [], operations: [],
    charges: [], quantityEvents: [], genealogy: [], signatures: [],
    decisions: linked ? [{id: '88', decisionAt, decision: 'REJECTED', supersedesDecisionId: null}] : [],
    pdfManifests: [{id: '89', generatedAt, releaseDecisionId: linked ? '88' : null}]
  }
  const unchanged = JSON.stringify(projection)
  ;(wrapper.vm as any).archive = projection
  await nextTick()
  return {projection, unchanged}
}

it.each([
  ['UTC跨日', '2026-12-03T16:05:00Z', '2026/12/04 00:05'],
  ['UTC跨年', '2026-12-31T16:05:00Z', '2027/01/01 00:05'],
  ['闰日', '2028-02-28T16:05:00Z', '2028/02/29 00:05'],
  ['已有北京时间偏移', '2027-01-01T00:05:00+08:00', '2027/01/01 00:05'],
  ['负偏移跨日', '2026-12-31T11:05:00-05:00', '2027/01/01 00:05'],
  ['毫秒边界', '2026-12-31T15:59:59.999Z', '2026/12/31 23:59']
])('%s：归档及关联决定采用同一北京时间，保留源值', async (_label, instant, expected) => {
  const {projection, unchanged} = await showProjection(instant, instant)
  expect(wrapper.get('[data-field="generatedAt"]').text()).toBe(expected)
  expect(wrapper.get('[data-field="releaseDecisionId"]').text()).toBe(`${expected} 拒绝`)
  expect(wrapper.get('[data-field="generatedAt"] span').attributes('title')).toBe(instant)
  expect(JSON.stringify(projection)).toBe(unchanged)
})

it('没有时间或关联时保留缺失提示，不生成日期', async () => {
  await showProjection(null, null, false)
  expect(wrapper.get('[data-field="generatedAt"]').text()).toBe('—')
  expect(wrapper.get('[data-field="releaseDecisionId"]').text()).toBe('—')
})
