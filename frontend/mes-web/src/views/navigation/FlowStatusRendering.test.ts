import {afterEach, beforeEach, expect, it, vi} from 'vitest'
import {defineComponent, h} from 'vue'
import {mount, flushPromises} from '@vue/test-utils'
import NavigationEntryList from './NavigationEntryList.vue'
import FinishedDetailView from '../finished/FinishedDetailView.vue'
import IncomingFacts from '../quality/IncomingFacts.vue'

const state = vi.hoisted(() => ({route: {} as any, api: vi.fn()}))
vi.mock('vue-router', () => ({useRoute: () => state.route, useRouter: () => ({replace: vi.fn(), push: vi.fn()}), onBeforeRouteLeave: vi.fn(), onBeforeRouteUpdate: vi.fn()}))
vi.mock('../../api/http', () => ({api: state.api, errorMessage: (e: Error) => e.message, idempotencyKey: () => 'status-projection'}))
vi.mock('../../stores/auth', () => ({useAuthStore: () => ({can: () => false})}))
const content = {template: '<div><slot /></div>'}
const Table = defineComponent({
  props: ['columns', 'dataSource'],
  setup(props, {slots}) {
    return () => h('table', (props.dataSource ?? []).map((record: unknown) => h('tr',
      props.columns.map((column: any) => h('td', {'data-field': column.key ?? column.dataIndex}, slots.bodyCell?.({column, record}))))))
  }
})
const options = {shallow: true, global: {stubs: {
  ACard: content, ATag: content, ASelect: content, ASelectOption: content, ATable: Table,
  AButton: true, ASpace: true, AAlert: true, AInput: true, AModal: true, APagination: true,
  ReadReference: true, IncomingReferencePicker: true, FinishedReferencePicker: true,
  TableOverflowHint: content
}}}
let wrapper: ReturnType<typeof mount> | undefined
beforeEach(() => state.api.mockReset())
afterEach(() => {wrapper?.unmount(); wrapper = undefined})

// Transport/display projections only: deliberately no business numbers, quantities,
// actors, readings or signatures. They are not valid create/acceptance fixtures.
it.each([['DIRECT', '直接执行'], ['SUB_BATCH', '子批执行']])('execution entry renders %s in Chinese without changing its code', async (unitType, label) => {
  state.route = {meta: {navigationContext: 'execution', title: '生产执行'}, query: {}}
  const row = {unitType, status: 'READY'}
  state.api.mockResolvedValue({items: [row], total: 1, page: 0, size: 20})
  wrapper = mount(NavigationEntryList, options)
  await flushPromises()
  expect(wrapper.get('[data-field="unitType"]').text()).toBe(label)
  expect(wrapper.get('[data-field="status"]').text()).toBe('就绪')
  expect(row).toEqual({unitType, status: 'READY'})
})

it.each([
  ['COLLECTED', '已取样'], ['RECEIVED', '已接收'], ['IN_TEST', '检验中'],
  ['TEST_COMPLETED', '检验完成'], ['PENDING_EXTERNAL_REVIEW', 'PENDING_EXTERNAL_REVIEW']
])('finished sample renders %s while keeping its original state', async (status, label) => {
  state.route = {meta: {resource: 'sampling', mode: 'view'}, params: {id: '107'}, query: {}, fullPath: '/finished/sampling/107'}
  const sample = {status}
  state.api.mockResolvedValue({sample})
  wrapper = mount(FinishedDetailView, options)
  await flushPromises()
  expect(wrapper.get('.finished-sample-facts').text()).toContain(label)
  expect(sample.status).toBe(status)
})

it('trace facts show confirmed receipt status without needing a production page visit', () => {
  wrapper = mount(IncomingFacts, {props: {value: {status: 'CONFIRMED'}}})
  expect(wrapper.get('.master-read-value').text()).toBe('已确认')
})
