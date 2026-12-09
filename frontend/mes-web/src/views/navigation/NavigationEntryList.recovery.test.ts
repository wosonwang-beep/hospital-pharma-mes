import {afterEach, beforeEach, expect, it, vi} from 'vitest'
import {defineComponent, h, nextTick, reactive} from 'vue'
import {mount, flushPromises} from '@vue/test-utils'
import NavigationEntryList from './NavigationEntryList.vue'

const state = vi.hoisted(() => ({route: {} as any, api: vi.fn(), replace: vi.fn(), push: vi.fn()}))
vi.mock('vue-router', () => ({useRoute: () => state.route, useRouter: () => ({replace: state.replace, push: state.push})}))
vi.mock('../../api/http', () => ({api: state.api, errorMessage: (error: Error) => error.message}))
vi.mock('../../stores/auth', () => ({useAuthStore: () => ({can: () => false})}))

const Table = defineComponent({
  props: ['columns', 'dataSource'],
  setup(props, {slots}) {
    return () => h('table', (props.dataSource ?? []).map((record: any) =>
      h('tr', {'data-record': record.id}, props.columns.map((column: unknown) => h('td', slots.bodyCell?.({column, record}))))))
  }
})
const content = {template: '<div><slot /></div>'}
const options = {shallow: true, global: {stubs: {
  ACard: content, ATable: Table, AButton: {template: '<button><slot /></button>'},
  AAlert: {props: ['message'], template: '<p role="alert">{{message}}</p>'},
  AInput: true, ASelect: true, ASelectOption: true, ASpace: content,
  ATag: content, APagination: true, ReadReference: true
}}}
let wrapper: ReturnType<typeof mount> | undefined
const vm = () => wrapper!.vm as any
// ID-only transport projections distinguish response ownership; they are not
// valid business fixtures and never refer to records read from the DEV database.
const page = (id: string, index = 0) => ({items: [{id}], total: 1, page: index, size: 20})
function deferred() {
  let resolve!: (value: unknown) => void, reject!: (error: Error) => void
  const promise = new Promise((a, b) => {resolve = a; reject = b})
  return {promise, resolve, reject}
}
async function open(context = 'execution') {
  state.route = reactive({meta: {navigationContext: context, title: '业务入口'}, query: {}})
  state.api.mockResolvedValueOnce(page('98'))
  wrapper = mount(NavigationEntryList, options)
  await flushPromises()
  expect(wrapper.find('[data-record="98"]').exists()).toBe(true)
}
beforeEach(() => {vi.clearAllMocks(); state.api.mockReset(); state.replace.mockReset(); state.replace.mockResolvedValue(undefined)})
afterEach(() => {wrapper?.unmount(); wrapper = undefined})

it.each([['execution', 'COMPLETED'], ['finished-tests', 'COMPLETED'], ['balance', 'IN_PROGRESS'], ['qa-review', 'PENDING_QA'], ['release', 'PENDING_QA']])('%s: failed changed query removes obsolete results and retains criteria', async (context, status) => {
  await open(context)
  vm().filters = {keyword: '金银花', status}
  state.api.mockRejectedValueOnce(new Error('读取失败，请重试'))
  await wrapper!.get('form').trigger('submit')
  await flushPromises()
  expect(wrapper!.findAll('.result-card tr')).toHaveLength(0)
  expect(wrapper!.findAll('.result-card button')).toHaveLength(0)
  expect(wrapper!.get('[role="alert"]').text()).toBe('读取失败，请重试')
  expect(vm().rows.total).toBe(0)
  expect(vm().filters).toEqual({keyword: '金银花', status})
})

it('removes obsolete entry actions while a new page is still loading', async () => {
  await open()
  const pending = deferred(); state.api.mockReturnValueOnce(pending.promise)
  const loading = vm().load(1)
  await flushPromises()
  expect(vm().busy).toBe(true)
  expect(wrapper!.findAll('.result-card button')).toHaveLength(0)
  pending.resolve(page('99', 1)); await loading; await nextTick()
  expect(wrapper!.find('[data-record="99"]').exists()).toBe(true)
  expect(vm().rows.page).toBe(1)
})

it('retries the same filters and opens the newly returned execution unit', async () => {
  await open()
  vm().filters = {keyword: '金银花', status: 'READY'}
  state.api.mockRejectedValueOnce(new Error('暂时无法读取'))
  await vm().load()
  state.api.mockResolvedValueOnce(page('99'))
  await vm().load(); await nextTick()
  expect(wrapper!.find('[role="alert"]').exists()).toBe(false)
  expect(wrapper!.find('[data-record="98"]').exists()).toBe(false)
  expect(state.api.mock.lastCall?.[0]).toEqual({url: '/navigation/executions', params: {page: 0, size: 20, keyword: '金银花', status: 'READY'}})
  await wrapper!.get('.result-card button').trigger('click')
  expect(state.push).toHaveBeenCalledWith('/mes/execution/99')
})

it('does not resurrect an earlier result after the latest query failed', async () => {
  await open()
  const old = deferred(); state.api.mockReturnValueOnce(old.promise)
  const olderLoad = vm().load(); await flushPromises()
  state.api.mockRejectedValueOnce(new Error('最新查询失败'))
  await vm().load(1)
  old.resolve(page('99')); await olderLoad; await nextTick()
  expect(wrapper!.findAll('.result-card tr')).toHaveLength(0)
  expect(vm().error).toBe('最新查询失败')
  expect(vm().busy).toBe(false)
})

it('ignores an obsolete failure after the latest query succeeded', async () => {
  await open()
  const old = deferred(); state.api.mockReturnValueOnce(old.promise)
  const olderLoad = vm().load(); await flushPromises()
  state.api.mockResolvedValueOnce(page('100', 1))
  await vm().load(1)
  old.reject(new Error('旧查询失败')); await olderLoad; await nextTick()
  expect(wrapper!.find('[data-record="100"]').exists()).toBe(true)
  expect(vm().error).toBe('')
  expect(vm().busy).toBe(false)
})

it('does not retain old entries when updating the query URL fails', async () => {
  await open()
  state.replace.mockRejectedValueOnce(new Error('查询地址更新失败'))
  await vm().load(1); await nextTick()
  expect(wrapper!.findAll('.result-card tr')).toHaveLength(0)
  expect(vm().error).toBe('查询地址更新失败')
  expect(state.api).toHaveBeenCalledTimes(1)
})
