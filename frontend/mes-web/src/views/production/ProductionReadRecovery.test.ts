import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import {reactive} from 'vue'
import {flushPromises, mount} from '@vue/test-utils'
import ProductionListView from './ProductionListView.vue'
import ProductionDetailView from './ProductionDetailView.vue'
import ExecutionWorkbench from './ExecutionWorkbench.vue'

const state = vi.hoisted(() => ({route: {} as any, api: vi.fn(), replace: vi.fn(), push: vi.fn(), leave: vi.fn(), update: vi.fn()}))
vi.mock('vue-router', () => ({useRoute: () => state.route, useRouter: () => ({replace: state.replace, push: state.push}), onBeforeRouteLeave: state.leave, onBeforeRouteUpdate: state.update}))
vi.mock('../../api/http', () => ({api: state.api, errorMessage: (e: Error) => e.message, idempotencyKey: () => 'read-recovery-request'}))
vi.mock('../../stores/auth', () => ({useAuthStore: () => ({can: () => true})}))

let wrapper: ReturnType<typeof mount> | undefined
const vm = () => wrapper!.vm as any
// Transport ownership projections only: no valid production/quality fixtures,
// DEV reads, business numbers, quantities, signatures or write requests.
const record = (id: string) => ({id, status: 'DRAFT', allowedActions: ['RELEASE'], versionNo: 1})
function response({url}: {url: string}): unknown {
  if (url === '/main-batches' || url === '/production-orders') return {items: [record('98')], total: 1, page: 0, size: 20}
  if (/\/(operations|weighings|material-charges|forms|execution-units|reservations)$/.test(url)) return []
  const id = url.split('/').slice(-1)[0]!
  return url.startsWith('/execution-units/') ? {id, mainBatchId: id === '98' ? '198' : '199', status: 'READY'} : record(id)
}
function deferred() {
  let resolve!: (value: unknown) => void, reject!: (error: Error) => void
  const promise = new Promise((a, b) => {resolve = a; reject = b})
  return {promise, resolve, reject}
}
async function open(component: any, list = false) {
  state.route = reactive({meta: {resource: 'batches', mode: list ? 'list' : 'view'}, params: {id: '98'}, query: {}, fullPath: list ? '/production/batches' : '/production/batches/98'})
  wrapper = mount(component, {shallow: true})
  await flushPromises()
}
async function changeId(id: string) {
  state.route.params.id = id
  state.route.fullPath = `/production/batches/${id}`
  await flushPromises()
}
beforeEach(() => {vi.clearAllMocks(); state.api.mockReset(); state.api.mockImplementation(async args => response(args)); state.replace.mockReset(); state.replace.mockResolvedValue(undefined)})
afterEach(() => {wrapper?.unmount(); wrapper = undefined; vi.restoreAllMocks()})

describe('production list query ownership', () => {
  it('removes obsolete records on failure and retains query for retry', async () => {
    await open(ProductionListView, true)
    vm().query.keyword = '金银花'
    state.api.mockRejectedValueOnce(new Error('读取失败'))
    await vm().search()
    expect(vm().rows).toEqual([])
    expect(vm().total).toBe(0)
    expect(vm().query.keyword).toBe('金银花')
    expect(vm().error).toBe('读取失败')
    await vm().search()
    expect(vm().rows[0].id).toBe('98')
    expect(vm().error).toBe('')
  })
  it('does not let an older query replace the latest results', async () => {
    await open(ProductionListView, true)
    const old = deferred(); state.api.mockReturnValueOnce(old.promise)
    vm().query.keyword = '金银花'; const loading = vm().search(); await flushPromises()
    state.api.mockResolvedValueOnce({items: [record('99')], total: 1})
    vm().query.keyword = '甘草'; await vm().search()
    old.resolve({items: [record('98')], total: 1}); await loading
    expect(vm().rows[0].id).toBe('99')
  })
  it('keeps the latest pending request busy when an earlier request fails', async () => {
    await open(ProductionListView, true)
    const old = deferred(), latest = deferred()
    state.api.mockReturnValueOnce(old.promise); const first = vm().search(); await flushPromises()
    state.api.mockReturnValueOnce(latest.promise); const second = vm().search(2); await flushPromises()
    old.reject(new Error('旧请求失败')); await first
    expect(vm().busy).toBe(true)
    expect(vm().error).toBe('')
    latest.resolve({items: [], total: 0}); await second
    expect(vm().busy).toBe(false)
  })
  it('handles query URL failure without exposing stale results', async () => {
    await open(ProductionListView, true)
    state.replace.mockRejectedValueOnce(new Error('地址更新失败'))
    await expect(vm().search()).resolves.toBeUndefined()
    expect(vm().rows).toEqual([])
    expect(vm().error).toBe('地址更新失败')
  })
})

describe('production batch detail ownership', () => {
  it('removes old record and command eligibility after route loading fails', async () => {
    await open(ProductionDetailView)
    expect(vm().actions).toContain('release')
    state.api.mockRejectedValueOnce(new Error('批次读取失败'))
    await changeId('99')
    expect(vm().record).toBeNull()
    expect(vm().actions).toEqual([])
    expect(vm().executions).toEqual([])
    expect(vm().reservations).toEqual([])
  })
  it('ignores an obsolete main record and does not read children with a new route ID', async () => {
    await open(ProductionDetailView)
    const old = deferred(); state.api.mockReturnValueOnce(old.promise)
    const loading = vm().load(); await flushPromises()
    await changeId('99')
    state.api.mockClear()
    old.resolve(record('98')); await loading
    expect(vm().record.id).toBe('99')
    expect(state.api).not.toHaveBeenCalled()
  })
  it('ignores old child data after a new batch finished loading', async () => {
    await open(ProductionDetailView)
    const child = deferred()
    state.api.mockImplementation(args => args.url === '/main-batches/98/execution-units' ? child.promise : Promise.resolve(response(args)))
    const loading = vm().load(); await flushPromises()
    await changeId('99')
    child.resolve([{id: '98'}]); await loading
    expect(vm().record.id).toBe('99')
    expect(vm().executions).toEqual([])
  })
  it('does not replace the latest success with an old error', async () => {
    await open(ProductionDetailView)
    const old = deferred(); state.api.mockReturnValueOnce(old.promise)
    const loading = vm().load(); await flushPromises()
    await changeId('99')
    old.reject(new Error('旧批读取失败')); await loading
    expect(vm().record.id).toBe('99')
    expect(vm().error).toBe('')
  })
})

describe('execution workbench ownership', () => {
  it('clears the previous execution and related data when a new read fails', async () => {
    await open(ExecutionWorkbench)
    state.api.mockRejectedValueOnce(new Error('执行单元读取失败'))
    await changeId('99')
    expect(vm().execution).toBeNull()
    expect(vm().batch).toBeNull()
    for (const key of ['operations', 'weighings', 'charges', 'forms']) expect(vm()[key]).toEqual([])
  })
  it('ignores the previous execution response and its dependent requests', async () => {
    await open(ExecutionWorkbench)
    const old = deferred(); state.api.mockReturnValueOnce(old.promise)
    const loading = vm().load(); await flushPromises()
    await changeId('99'); state.api.mockClear()
    old.resolve({id: '98', mainBatchId: '198', status: 'READY'}); await loading
    expect(vm().execution.id).toBe('99')
    expect(vm().batch.id).toBe('199')
    expect(state.api).not.toHaveBeenCalled()
  })
  it('ignores obsolete operation results and errors after switching units', async () => {
    await open(ExecutionWorkbench)
    const operations = deferred(), weighing = deferred()
    state.api.mockImplementation(args => args.url === '/execution-units/98/operations' ? operations.promise : args.url === '/execution-units/98/weighings' ? weighing.promise : Promise.resolve(response(args)))
    const loading = vm().load(); await flushPromises()
    await changeId('99')
    operations.resolve([{id: '98', status: 'READY'}]); weighing.reject(new Error('旧称量读取失败')); await loading
    expect(vm().operations).toEqual([])
    expect(vm().error).toBe('')
    expect(vm().execution.id).toBe('99')
  })
  it('still reports a current dependent-read failure and permits reload', async () => {
    await open(ExecutionWorkbench)
    state.api.mockImplementation(args => args.url.endsWith('/operations') ? Promise.reject(new Error('工序读取失败')) : Promise.resolve(response(args)))
    await vm().load()
    expect(vm().error).toBe('工序读取失败')
    state.api.mockImplementation(async args => response(args))
    await vm().load()
    expect(vm().error).toBe('')
    expect(vm().execution.id).toBe('98')
  })
})

describe('production unsaved input recovery', () => {
  it('protects a new command draft after a previous command was saved', async () => {
    await open(ProductionDetailView)
    vm().saved = true
    vm().open('release')
    vm().form = {reason: '确认生产安排后下达生产批'}
    vi.spyOn(window, 'confirm').mockReturnValue(false)
    expect(state.leave.mock.calls[0]![0]()).toBe(false)
  })
  it('keeps edited planning date while reloading the current record version', async () => {
    await open(ProductionDetailView)
    state.route.meta.mode = 'edit'; state.route.fullPath += '/edit'; await flushPromises()
    vm().form.plannedDate = '2026-12-06'
    state.api.mockResolvedValueOnce({...record('98'), plannedDate: '2026-12-05', versionNo: 2})
    await vm().load()
    expect(vm().form.plannedDate).toBe('2026-12-06')
    expect(vm().record.versionNo).toBe(2)
  })
  it.each([['batch detail', ProductionDetailView], ['execution workbench', ExecutionWorkbench]])('%s confirms before same-component route changes discard input', async (_name, component) => {
    await open(component)
    vm().form = {reason: '复核工序记录后补充操作说明'}
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)
    const guard = state.update.mock.calls[0]?.[0]
    expect(guard).toBeTypeOf('function')
    expect(guard({fullPath: '/production/batches/99'}, {fullPath: '/production/batches/98'})).toBe(false)
    expect(confirm).toHaveBeenCalledTimes(1)
    expect(vm().form.reason).toBe('复核工序记录后补充操作说明')
    confirm.mockReturnValue(true)
    expect(guard({fullPath: '/production/batches/99'}, {fullPath: '/production/batches/98'})).toBe(true)
  })
  it('protects execution input when leaving and permits leaving when empty', async () => {
    await open(ExecutionWorkbench)
    vm().form = {reason: '复核投料记录后补充操作说明'}
    vi.spyOn(window, 'confirm').mockReturnValue(false)
    const guard = state.leave.mock.calls[0]?.[0]
    expect(guard).toBeTypeOf('function')
    expect(guard()).toBe(false)
    vm().form = {}
    expect(guard()).toBe(true)
  })
})
