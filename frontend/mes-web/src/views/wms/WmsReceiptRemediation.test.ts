import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import {flushPromises, mount} from '@vue/test-utils'
import {defineComponent, h, nextTick} from 'vue'
import ReceiptLiveView from './ReceiptLiveView.vue'
import ReceiptAttachments from './ReceiptAttachments.vue'
import IncomingListView from '../quality/IncomingListView.vue'
import {SOURCE_CONTRACT} from './receiptLiveRuntime'

const state = vi.hoisted(() => ({
 api: vi.fn(), push: vi.fn(), replace: vi.fn(), key: 0,
 route: {meta: {mode: 'view'} as Record<string, string>, params: {id: '501'} as Record<string, string>, query: {} as Record<string, string>, fullPath: '/wms/receipts/501'},
 receipt: {} as Record<string, any>, linkFailure: false, sourceFailures: 0, numberFailures: 0,
 attachmentConflicts: 0, createdInspection: false, locationWarehouse: '2', receiptWait: null as Promise<unknown> | null,
}))
vi.mock('vue-router', () => ({useRoute: () => state.route, useRouter: () => ({push: state.push, replace: state.replace}), onBeforeRouteLeave: vi.fn()}))
vi.mock('../../api/http', () => ({api: state.api, http: {get: vi.fn()}, errorMessage: (e: Error) => e.message, idempotencyKey: () => 'receipt-transport-' + (++state.key)}))
vi.mock('../../stores/auth', () => ({useAuthStore: () => ({can: () => true, identity: {userId: '91', organizationId: '1', displayName: '陈惠', permissionCodes: []}})}))
vi.mock('ant-design-vue', () => ({message: {success: vi.fn(), error: vi.fn(), info: vi.fn()}}))

// Complete in-memory receiving scenario; no HTTP, database, certification,
// laboratory measurement, signature or release evidence is generated.
// The source relationship is a transport response for validation/recovery,
// not a claim that a real supplier has been qualified.
const material = {id: '6', materialCode: 'FL-0006', materialName: '苯甲酸钠', specification: '药用级', packageSpec: '25 kg/桶', baseUnitId: '4', status: 'ACTIVE'}
const supplier = {id: '3', supplierCode: 'GYS-0003', supplierName: '成都华邑药用辅料制造有限责任公司'}
const alternateSuppliers = [{id: '4', supplierCode: 'GYS-0004', supplierName: '湖南尔康制药股份有限公司'}, {id: '5', supplierCode: 'GYS-0005', supplierName: '安徽山河药用辅料股份有限公司'}]
const warehouse = {id: '2', warehouseCode: 'WH-RM', warehouseName: '原辅料仓库', status: 'ACTIVE'}
const unit = {id: '4', unitCode: 'kg', unitName: '千克', status: 'ACTIVE'}
const manufacturer = supplier.supplierName
const firstLocations = Array.from({length: 100}, (_, i) => ({id: String(2001 + i), warehouseId: '2', locationCode: 'RM-A-' + String(i + 1).padStart(3, '0'), locationName: '原辅料区第 ' + (i + 1) + ' 货位', status: 'ACTIVE'}))
const selectedLocation = () => ({id: '2101', warehouseId: state.locationWarehouse, locationCode: 'RM-A-101', locationName: '原辅料区第 101 货位', status: 'ACTIVE'})
const fileText = '苯甲酸钠到货清单：25 kg，1 桶。'
const uploaded = {id: '801', fileName: '苯甲酸钠到货清单.txt', mediaType: 'text/plain', byteLength: new TextEncoder().encode(fileText).length, sha256: '1'.repeat(64), uploadedBy: '91', uploadedAt: '2026-12-12T01:00:00Z', recordVersion: 0, retentionStatus: 'ACTIVE'}
function receipt() {
 return {id: '501', versionNo: 2, inputContract: SOURCE_CONTRACT, receiptNo: '202612120001', supplierId: '3', warehouseId: '2', purchaseOrderNo: 'CG-20261201-0087', deliveryNoteNo: 'SHD-20261211-0087', arrivalDate: '2026-12-11', acceptanceText: '按到货清单核对苯甲酸钠包装数量', transportCheckPassed: true, recordStatus: 'APPROVED', createdBy: '91', createdAt: '2026-12-12T00:30:00Z', receivedAt: '2026-12-12T00:30:00Z', confirmedBy: '92', confirmedAt: '2026-12-12T01:00:00Z', allowedActions: [],
  items: [{id: '601', materialId: '6', materialLotId: '701', lotNo: '2026120001', manufacturerLotNo: 'BJ-20261201', supplierLotNo: '', manufactureDate: '2026-12-01', expiryDate: '2028-11-30', retestDate: '2027-11-30', receivedQty: '25.000000', unitId: '4', locationId: '2001', containerId: null, packageSpec: '25 kg/桶', packageCount: 1, packageCheckPassed: true, sealCheckPassed: true, labelCheckPassed: true, damageCheckPassed: true, contaminationCheckPassed: true, materialSnapshot: material, sourceSnapshot: {manufacturerName: manufacturer}, qualityStatus: 'QUARANTINE', inventoryStatus: 'BLOCKED'}]}
}
function copy<T>(value: T): T { return JSON.parse(JSON.stringify(value)) as T }
function page(items: unknown[], total = items.length) { return {items, total, page: 0, size: 100} }
function conflict() { return Object.assign(new Error('收货记录版本已变化'), {isAxiosError: true, response: {status: 409, data: {fieldErrors: []}}}) }
async function transport(q: any): Promise<any> {
 if (q.url === '/units') return page([unit])
 if (q.url === '/units/4') return unit
 if (q.url === '/materials/6') return material
 if (q.url === '/suppliers/3') return supplier
 if (q.url === '/suppliers/4' || q.url === '/suppliers/5') return alternateSuppliers.find(row => row.id === q.url.split('/').pop())
 if (q.url === '/warehouses/2') return warehouse
 if (q.url === '/users/91' || q.url === '/admin/users/91') return {id: '91', displayName: '陈惠', username: 'chenhui'}
 if (q.url === '/users/92') return {id: '92', displayName: '王海燕', username: 'wanghaiyan'}
 if (q.url === '/locations') return page(firstLocations, 101)
 if (q.url === '/locations/2101') return selectedLocation()
 if (q.url.startsWith('/locations/')) return firstLocations.find(x => x.id === q.url.split('/').pop())
 if (q.url === '/wms/receipts/source-context') {
  if (state.sourceFailures-- > 0) throw new Error('供货来源读取暂不可用')
  return {material, source: {materialId: '6', supplierId: String(q.params.supplierId), manufacturerName: manufacturer}}
 }
 if (q.url === '/wms/receipts/number-reservations') {
  if (state.numberFailures-- > 0) throw new Error('物料批号已预约，响应传输中断')
  return {lotNo: '2026120001', clientLineId: q.data.clientLineId}
 }
 if (q.url === '/quality/inspection-requests') return page([])
 if (q.url === '/quality/sampling-tasks') return page([])
 if (q.url === '/wms/receipts/501/items/601/inspection-request') {
  if (q.method === 'POST') {state.createdInspection = true; state.receipt.items[0].qualityStatus = 'PENDING_SAMPLING'; return {id: '901', requestNo: '202612120001', status: 'SUBMITTED'}}
  if (state.linkFailure) throw new Error('请验关联读取暂不可用')
  return {receiptId: '501', receiptItemId: '601', materialLotId: '701', canCreate: !state.createdInspection, inspectionRequest: state.createdInspection ? {id: '901', requestNo: '202612120001', status: 'SUBMITTED'} : null}
 }
 if (q.url === '/attachments' && q.method === 'POST') return uploaded
 if (q.url === '/wms/receipts/501/attachments') {
  if (q.method === 'POST') {
   if (state.attachmentConflicts-- > 0) {state.receipt.versionNo = 3; throw conflict()}
   return {id: '802', attachment: uploaded, purpose: q.data.purpose, reason: q.data.reason}
  }
  return []
 }
 if (q.url === '/wms/receipts/501') {
  if (q.method === 'PUT') return copy({...state.receipt, versionNo: 3})
  if (state.receiptWait) return state.receiptWait
  return copy(state.receipt)
 }
 throw new Error('未声明的收货运输请求：' + q.url)
}
const Slot = defineComponent({setup(_, {slots}) { return () => h('div', slots.default?.()) }})
const stubs = {ACard: Slot, AAlert: Slot, AModal: Slot, AButton: Slot, ASpace: Slot, ATag: Slot, ASelect: Slot, ASelectOption: Slot, ASpin: Slot, AEmpty: Slot}
let wrapper: ReturnType<typeof mount> | undefined
beforeEach(() => {
 state.api.mockReset(); state.api.mockImplementation(transport); state.push.mockReset(); state.replace.mockReset(); state.replace.mockResolvedValue(undefined); state.key = 0
 state.route.meta = {mode: 'view'}; state.route.params = {id: '501'}; state.route.query = {}; state.route.fullPath = '/wms/receipts/501'
 state.receipt = receipt(); state.linkFailure = false; state.sourceFailures = 0; state.numberFailures = 0; state.attachmentConflicts = 0; state.createdInspection = false; state.locationWarehouse = '2'; state.receiptWait = null
})
afterEach(() => {wrapper?.unmount(); wrapper = undefined; vi.restoreAllMocks()})
async function open(mode = 'view', attachments = false) {
 state.route.meta = {mode}; state.route.params = mode === 'create' ? {} : {id: '501'}; state.route.fullPath = '/wms/receipts/' + (mode === 'create' ? 'create' : '501' + (mode === 'edit' ? '/edit' : ''))
 wrapper = mount(ReceiptLiveView, {shallow: true, global: {stubs: {...stubs, ReceiptAttachments: !attachments}}})
 await flushPromises(); return wrapper.vm as any
}
function fillPhysicalFacts(line: any) {
 Object.assign(line, {manufacturerLotNo: 'BJ-20261201', supplierLotNo: '', manufactureDate: '2026-12-01', expiryDate: '2028-11-30', retestDate: '2027-11-30', receivedQty: '25', unit: '4', packageSpec: '25 kg/桶', packageCount: 1, location: '2101'})
}
async function newLine(vm: any) {
 Object.assign(vm.form, {receiptNo: '202612120001', supplier: '3', arrivalDate: '2026-12-11', acceptanceText: '按到货清单核对苯甲酸钠包装数量'})
 await vm.selectWarehouse('2'); vm.openAddLine(); await vm.selectMaterial(vm.lineDraft, '6'); fillPhysicalFacts(vm.lineDraft)
}
function receivingDraft(twoLots = false) {
 Object.assign(state.receipt, {recordStatus: 'DRAFT', confirmedBy: null, confirmedAt: null, transportCheckPassed: false, allowedActions: ['UPDATE', 'CONFIRM']})
 const first = state.receipt.items[0]
 Object.assign(first, {materialLotId: null, qualityStatus: null, inventoryStatus: null, packageCheckPassed: false, sealCheckPassed: false, labelCheckPassed: false, damageCheckPassed: false, contaminationCheckPassed: false})
 if (twoLots) state.receipt.items.push({...copy(first), id: '602', lotNo: '2026120002', manufacturerLotNo: 'BJ-20261202', manufactureDate: '2026-12-02', expiryDate: '2028-12-01', retestDate: '2027-12-01'})
}
function deferredResponse() {
 let resolve!: (value: unknown) => void
 const promise = new Promise<unknown>(r => {resolve = r})
 return {promise, resolve}
}
function mutations(path: string) {return state.api.mock.calls.map(([q]) => q).filter(q => q.url === path && q.method === 'POST')}

describe('receipt recovery and contract boundaries', () => {
 it('accepts a selected active location outside the first 100 and rejects another warehouse', async () => {
  const vm = await open('create'); await newLine(vm)
  await vm.confirmLineModal()
  expect(vm.lineModalErrors).toEqual([]); expect(vm.form.items).toHaveLength(1); expect(vm.form.items[0].location).toBe('2101')
  expect(state.api.mock.calls.some(([q]) => q.url === '/locations/2101')).toBe(true)
  vm.openEditLine(0); state.locationWarehouse = '3'; await vm.confirmLineModal()
  expect(vm.lineModalOpen).toBe(true); expect(vm.lineModalErrors.join('；')).toContain('当前收货仓库')
 })
 it('shows a recoverable location lookup failure while retaining the selected location and quantity', async () => {
  const vm = await open('create'); await newLine(vm)
  state.api.mockImplementation(async q => {if (q.url === '/locations/2101') throw new Error('存放库位读取暂不可用'); return transport(q)})
  await vm.confirmLineModal()
  expect(vm.lineModalOpen).toBe(true); expect(vm.lineModalErrors.join('；')).toContain('读取')
  expect(vm.lineDraft.location).toBe('2101'); expect(vm.lineDraft.receivedQty).toBe('25')
  state.api.mockImplementation(transport); await vm.confirmLineModal(); expect(vm.form.items).toHaveLength(1)
 })
 it('saves an existing legacy draft without upgrading its contract or inventing production lot and arrival facts', async () => {
  Object.assign(state.receipt, {recordStatus: 'DRAFT', inputContract: null, arrivalDate: null, transportCheckPassed: false, confirmedAt: null, confirmedBy: null, allowedActions: ['UPDATE', 'CONFIRM']})
  Object.assign(state.receipt.items[0], {manufacturerLotNo: null, supplierLotNo: 'BJ-20261201', materialLotId: null, qualityStatus: null, inventoryStatus: null, packageCheckPassed: false, sealCheckPassed: false, labelCheckPassed: false, damageCheckPassed: false, contaminationCheckPassed: false})
  const vm = await open('edit'); vm.form.reason = '核对苯甲酸钠到货包装数量'; await vm.saveDraft()
  const put = state.api.mock.calls.map(([q]) => q).find(q => q.url === '/wms/receipts/501' && q.method === 'PUT')
  expect(put).toBeDefined(); expect(put.data).not.toHaveProperty('inputContract'); expect(put.data).not.toHaveProperty('arrivalDate')
  expect(put.data.items[0]).toMatchObject({manufacturerLotNo: null, supplierLotNo: 'BJ-20261201', receivedQty: '25.000000'})
 })
 it('continues to require source-contract arrival date and production lot', async () => {
  const vm = await open('create'); await newLine(vm); vm.lineDraft.manufacturerLotNo = ''; await vm.confirmLineModal()
  expect(vm.lineModalErrors.join('；')).toContain('生产批号')
  vm.form.arrivalDate = ''; const errors = await vm.validateRecord(vm.form); expect(errors.join('；')).toContain('到货日期')
 })
 it('keeps an association read failure distinct from a successful empty association and supports retry', async () => {
  state.linkFailure = true; const vm = await open()
  const table = () => wrapper!.find('.receipt-flow-table tbody').text()
  expect(table()).toContain('关联读取失败'); expect(table()).not.toContain('未请验')
  expect(mutations('/wms/receipts/501/items/601/inspection-request')).toHaveLength(0)
  state.linkFailure = false; await vm.loadReceiptInspectionLinks(vm.current); await nextTick()
  expect(table()).toContain('未请验'); expect(table()).toContain('生成请验单')
 })
 it.each(['source', 'number'] as const)('retries a failed %s step with the same line intention and retained physical input', async phase => {
  const vm = await open('create'); vm.form.supplier = '3'; vm.openAddLine()
  if (phase === 'source') state.sourceFailures = 1; else state.numberFailures = 1
  const intention = vm.lineDraft.assignmentKey
  await vm.selectMaterial(vm.lineDraft, '6'); fillPhysicalFacts(vm.lineDraft)
  expect(vm.lineDraft.lotNo).toBe('')
  await vm.selectMaterial(vm.lineDraft, '6')
  expect(vm.lineDraft.lotNo).toBe('2026120001'); expect(vm.lineDraft.manufacturerName).toBe(manufacturer)
  expect(vm.lineDraft.assignmentKey).toBe(intention); expect(vm.lineDraft.receivedQty).toBe('25'); expect(vm.lineDraft.manufacturerLotNo).toBe('BJ-20261201')
  const reserved = mutations('/wms/receipts/number-reservations')
  expect(reserved).toHaveLength(phase === 'source' ? 1 : 2)
  expect(new Set(reserved.map(q => q.data.clientLineId))).toEqual(new Set([intention + ':6']))
  if (phase === 'number') expect(reserved[0].headers['Idempotency-Key']).toBe(reserved[1].headers['Idempotency-Key'])
 })
 it('refreshes the server lot state after one-click inspection without clearing pending attachment input', async () => {
  const vm = await open('view', true); const attachment = wrapper!.findComponent(ReceiptAttachments).vm as any
  attachment.reason = '补充苯甲酸钠到货清单'; attachment.purpose = 'DELIVERY_DOCUMENT'
  await vm.generateInspectionRequest(vm.current.items[0]); await flushPromises()
  expect(vm.current.items[0].qualityStatus).toBe('PENDING_SAMPLING'); expect(vm.inspectionByItem['601'].inspectionRequest.requestNo).toBe('202612120001')
  expect(wrapper!.findComponent(ReceiptAttachments).vm.$).toBe(attachment.$); expect(attachment.reason).toBe('补充苯甲酸钠到货清单')
 })
 it('retains uploaded attachment, purpose and reason across 409 refresh and retries only the same attachment link', async () => {
  state.attachmentConflicts = 1; const vm = await open('view', true); const attachment = wrapper!.findComponent(ReceiptAttachments).vm as any
  const file = new File([fileText], uploaded.fileName, {type: uploaded.mediaType}); attachment.select({target: {files: [file]}})
  attachment.purpose = 'DELIVERY_DOCUMENT'; attachment.reason = '关联苯甲酸钠到货清单'; await attachment.save()
  expect(attachment.conflict).toBe(true); expect(attachment.uploaded.id).toBe('801')
  let resolve!: (r: unknown) => void; state.receiptWait = new Promise(r => {resolve = r})
  const refresh = vm.refreshAttachments(); await nextTick()
  expect(wrapper!.findComponent(ReceiptAttachments).exists()).toBe(true)
  resolve(copy(state.receipt)); await refresh; await flushPromises(); state.receiptWait = null
  const recovered = wrapper!.findComponent(ReceiptAttachments).vm as any
  expect(recovered.$).toBe(attachment.$); expect(recovered.file).toBe(file); expect(recovered.uploaded.id).toBe('801')
  expect(recovered.purpose).toBe('DELIVERY_DOCUMENT'); expect(recovered.reason).toBe('关联苯甲酸钠到货清单'); expect(recovered.conflict).toBe(false)
  await recovered.save()
  expect(mutations('/attachments')).toHaveLength(1)
  const links = mutations('/wms/receipts/501/attachments')
  expect(links).toHaveLength(2); expect(links.map(q => q.data.attachmentId)).toEqual(['801', '801'])
  expect(links.map(q => q.data.versionNo)).toEqual([2, 3])
 })
 it('does not let an older supplier switch clear facts entered after the latest supplier has loaded', async () => {
  receivingDraft(true); const vm = await open('edit'); const slow = deferredResponse(); let delayed = false
  state.api.mockImplementation(q => {
   if (q.url === '/wms/receipts/source-context' && q.params.supplierId === '4' && !delayed) {delayed = true; return slow.promise}
   return transport(q)
  })
  const earlier = vm.selectSupplier('4'); await flushPromises()
  await vm.selectSupplier('5')
  const entered = {manufacturerLotNo: 'BJ-20261202', supplierLotNo: 'SH-20261202', manufactureDate: '2026-12-02', expiryDate: '2028-12-01', retestDate: '2027-12-01', packageCheckPassed: true, sealCheckPassed: true, labelCheckPassed: true, damageCheckPassed: true, contaminationCheckPassed: true}
  Object.assign(vm.form.items[1], entered)
  slow.resolve({material, source: {materialId: '6', supplierId: '4', manufacturerName: manufacturer}})
  await earlier; await flushPromises()
  expect(vm.form.supplier).toBe('5'); expect(vm.form.items[1]).toMatchObject(entered)
  expect(vm.form.items.map((row: any) => row.sourceLoading)).toEqual([false, false])
 })
 it('blocks editing a line during source loading and allows a fresh editable draft after loading completes', async () => {
  receivingDraft(); const vm = await open('edit'); const slow = deferredResponse()
  state.api.mockImplementation(q => q.url === '/wms/receipts/source-context' && q.params.supplierId === '4' ? slow.promise : transport(q))
  const changing = vm.selectSupplier('4'); await flushPromises()
  expect(vm.form.items[0].sourceLoading).toBe(true)
  vm.openEditLine(0)
  const openedWhileLoading = vm.lineModalOpen
  const editButton = wrapper!.find('.receipt-summary-table tbody tr button')
  const labelWhileLoading = editButton.text(), disabledWhileLoading = editButton.attributes('disabled')
  slow.resolve({material, source: {materialId: '6', supplierId: '4', manufacturerName: manufacturer}})
  await changing; await flushPromises()
  expect(openedWhileLoading).toBe(false); expect(labelWhileLoading).toContain('来源读取中'); expect(disabledWhileLoading).toBeDefined()
  vm.openEditLine(0); expect(vm.lineModalOpen).toBe(true); expect(vm.lineDraft.sourceLoading).toBe(false)
  fillPhysicalFacts(vm.lineDraft); await vm.confirmLineModal(); expect(vm.lineModalOpen).toBe(false)
 })
 it('sends no write after leaving the edit page while selected-location validation is pending', async () => {
  receivingDraft(); const vm = await open('edit'); vm.form.reason = '核对苯甲酸钠到货包装数量'
  const slow = deferredResponse()
  state.api.mockImplementation(q => q.url === '/locations/2001' ? slow.promise : transport(q))
  const saving = vm.saveDraft(); await flushPromises()
  wrapper!.unmount(); wrapper = undefined
  state.route.meta = {mode: 'list'}; state.route.params = {}; state.route.fullPath = '/wms/receipts'
  slow.resolve(firstLocations[0]); await saving
  expect(state.api.mock.calls.filter(([q]) => q.method === 'POST' || q.method === 'PUT')).toHaveLength(0)
 })
 it('offers the existing pending-warehouse status and sends that exact filter to the existing sampling list', async () => {
  state.route.meta = {resource: 'sampling-tasks'}; state.route.params = {}; state.route.fullPath = '/quality/sampling-tasks'
  wrapper = mount(IncomingListView, {shallow: true, global: {stubs}})
  await flushPromises(); const vm = wrapper.vm as any
  expect(vm.states).toContain('PENDING_WAREHOUSE'); vm.status = 'PENDING_WAREHOUSE'; await vm.search()
  const samplingCalls = state.api.mock.calls.filter(([q]) => q.url === '/quality/sampling-tasks')
  expect(samplingCalls[samplingCalls.length - 1]?.[0].params.status).toBe('PENDING_WAREHOUSE')
 })
})
