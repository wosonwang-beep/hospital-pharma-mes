import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import {flushPromises, mount} from '@vue/test-utils'
import {reactive} from 'vue'
import MaterialRequestDetailView from './MaterialRequestDetailView.vue'
import MaterialRequestPicker from './MaterialRequestPicker.vue'
import IssueDetailView from './IssueDetailView.vue'
import IssueReturnCreateView from './IssueReturnCreateView.vue'

const h=vi.hoisted(()=>({api:vi.fn(),route:null as any,push:vi.fn(),replace:vi.fn(),key:0}))
vi.mock('vue-router',()=>({useRoute:()=>h.route,useRouter:()=>({push:h.push,replace:h.replace}),onBeforeRouteLeave:vi.fn()}))
vi.mock('../../api/http',()=>({api:h.api,errorMessage:(e:Error)=>e.message,idempotencyKey:()=>String(++h.key)}))
vi.mock('../../stores/auth',()=>({useAuthStore:()=>({can:()=>true})}))

// In-memory workflow samples derived from the approved request/issue contract
// and the reviewed 100 g potassium chloride / 900 mL water prescription.
// IDs below own only these unit samples; no API server, DB, quality fact or
// existing controlled record is written. Source metadata is kept separately.
const batch={id:'324',status:'IN_PROGRESS',batchNo:'KCL-20261012234332-R',productName:'氯化钾溶液',
 processSnapshot:{snapshot:{materials:[{id:'1',materialCode:'M-KCL',materialName:'氯化钾',specification:'药用级',baseUnitId:'1'}],
 prescription:{items:[{formulaItemId:'602',materialId:'1',materialName:'氯化钾',requiredQty:'100',unitId:'1'}]}}}}
const demand={id:'910001',mainBatchId:'324',status:'SUBMITTED',versionNo:1,requestNo:'202612120001',
 items:[{id:'910011',formulaItemId:'602',materialId:'1',materialName:'氯化钾',requestedQty:'100',issuedQty:'0',remainingQty:'100',unitId:'1',unitName:'克'}]}
const issueLine={id:'910021',materialRequestItemId:'910011',formulaItemId:'602',materialId:'1',materialName:'氯化钾',materialLotId:'910031',issuedQty:'60',unitId:'1'}
const source={id:'910002',materialRequestId:'910001',mainBatchId:'324',status:'DRAFT',versionNo:2,issueNo:'202612120001',items:[issueLine],returns:[],allowedActions:['UPDATE','CONFIRM']}
let wrapper:ReturnType<typeof mount>|undefined
beforeEach(()=>{
 h.api.mockReset();h.push.mockReset();h.replace.mockReset();h.key=0
 h.route=reactive({meta:{mode:'create'},params:{} as any,query:{} as any,fullPath:'/wms/create'})
 h.replace.mockImplementation(async (target:any)=>{
  const path=typeof target==='string'?target:target.path
  const match=path.match(/\/(\d+)(\/edit)?$/)
  h.route.params={id:match?.[1]};h.route.meta.mode=match?.[2]?'edit':'detail';h.route.fullPath=path
 })
 h.api.mockImplementation(async ({url}:any)=>{
  if(url==='/main-batches/324')return structuredClone(batch)
  if(url==='/material-requests/910001')return structuredClone(demand)
  if(url==='/material-issues/910002')return structuredClone(source)
  if(url.endsWith('/reservations'))return []
  return {items:[],total:0}
 })
 vi.spyOn(window,'confirm').mockReturnValue(true)
})
afterEach(()=>{wrapper?.unmount();wrapper=undefined;vi.restoreAllMocks()})
async function open(view:any){wrapper=mount(view,{shallow:true});await flushPromises();return wrapper.vm as any}
async function requestDraft(){
 const vm=await open(MaterialRequestDetailView)
 vm.selectBatch('324');await flushPromises()
 vm.items=[{formulaItemId:'602',requestedQty:'100',unitId:'1'}]
 return vm
}
function allocated(qty='60',unit='1'){return {...issueLine,id:undefined,issuedQty:qty,unitId:unit,requestedQty:'100',alreadyIssuedQty:'0',remainingQty:'100',requestUnitId:'1',requestUnitName:'克'}}
function conflict(){return Object.assign(new Error('记录已变化'),{isAxiosError:true,response:{status:409,data:{message:'记录已变化'}}})}

describe('WMS outbound workflow remediation',()=>{
 it('keeps the same saved request and line identities after submit fails',async()=>{
  const vm=await requestDraft()
  const saved={...demand,status:'DRAFT',versionNo:4,items:[{...demand.items[0],requestedQty:'100'}]}
  let attempts=0
  h.api.mockImplementation(async(q:any)=>{
   if(q.url==='/material-requests'&&q.method==='POST')return structuredClone(saved)
   if(q.url==='/material-requests/910001/submit'){if(++attempts===1)throw Error('提交连接中断');return {...saved,status:'SUBMITTED',versionNo:5}}
   if(q.url==='/material-requests/910001')return structuredClone(saved)
   if(q.url==='/main-batches/324')return structuredClone(batch)
   return {items:[],total:0}
  })
  await vm.save('',true);await flushPromises()
  expect(vm.record.id).toBe('910001')
  expect(vm.items[0].id).toBe('910011')
  expect(h.route.params.id).toBe('910001')
  expect(h.route.meta.mode).toBe('edit')
  await vm.save('',true);await flushPromises()
  expect(h.api.mock.calls.filter(([q])=>q.url==='/material-requests'&&q.method==='POST')).toHaveLength(1)
  expect(h.api.mock.calls.filter(([q])=>q.method==='PUT')).toHaveLength(0)
  const submits=h.api.mock.calls.filter(([q])=>q.url==='/material-requests/910001/submit')
  expect(submits).toHaveLength(2)
  expect(submits[1]![0].headers['Idempotency-Key']).toBe(submits[0]![0].headers['Idempotency-Key'])
 })
 it('recognizes a completed submit after a lost response before any further mutation',async()=>{
  const vm=await requestDraft();let submitted=false
  const saved={...demand,status:'DRAFT',versionNo:4,items:[{...demand.items[0]}]}
  h.api.mockImplementation(async(q:any)=>{
   if(q.url==='/material-requests'&&q.method==='POST')return structuredClone(saved)
   if(q.url.endsWith('/submit')){submitted=true;throw Error('响应中断')}
   if(q.url==='/material-requests/910001')return {...saved,status:submitted?'SUBMITTED':'DRAFT',versionNo:submitted?5:4}
   if(q.url==='/main-batches/324')return structuredClone(batch)
   return {items:[],total:0}
  })
  await vm.save('',true);await flushPromises()
  await vm.save('',true);await flushPromises()
  expect(h.api.mock.calls.filter(([q])=>q.method==='POST')).toHaveLength(2)
  expect(h.api.mock.calls.filter(([q])=>q.method==='PUT')).toHaveLength(0)
  expect(vm.record.status).toBe('SUBMITTED')
 })
 it('resolves a new frozen prescription identity when the legacy field is null',async()=>{
  const vm=await open(IssueDetailView)
  vm.batchContext=structuredClone(batch)
  expect(vm.formulaName({formulaItemId:null,prescriptionItemId:'602'})).toBe('氯化钾')
  expect(vm.formulaSpec({formulaItemId:null,prescriptionItemId:'602'})).toBe('药用级')
 })
 it('does not add a split row before its modal is confirmed',async()=>{
  const vm=await open(IssueDetailView);vm.items=[allocated()]
  const original=JSON.stringify(vm.items)
  vm.splitAllocation(0)
  expect(JSON.stringify(vm.items)).toBe(original)
  vm.lineModalOpen=false
  expect(JSON.stringify(vm.items)).toBe(original)
 })
 it('rejects cumulative allocation over the request even when each split is individually below it',async()=>{
  const vm=await open(IssueDetailView);vm.items=[allocated('60'),{...allocated('30'),materialLotId:'910032'}]
  vm.openEditLine(1);vm.lineDraft.issuedQty='50';await vm.confirmLineModal()
  expect(vm.items[1].issuedQty).toBe('30')
  expect(vm.lineModalErrors.join('')).toContain('累计')
 })
 it('compares allocation in the request unit using registered exact conversion',async()=>{
  const vm=await open(IssueDetailView);vm.items=[{...allocated('0.05','2'),remainingQty:'1000',requestedQty:'1000'}]
  vm.unitConversions=[{fromUnitId:'2',toUnitId:'1',materialId:null,factor:'1000'}]
  vm.unitScales={'1':6,'2':6}
  vm.openEditLine(0);vm.lineDraft.issuedQty='2';await vm.confirmLineModal()
  expect(vm.items[0].issuedQty).toBe('0.05')
  expect(vm.lineModalErrors.join('')).toContain('累计')
  vm.lineDraft.issuedQty='0.5';await vm.confirmLineModal()
  expect(vm.items[0].issuedQty).toBe('0.5')
 })
 it('reloads linked demand for a saved draft without dropping its saved allocation',async()=>{
  h.route.meta.mode='edit';h.route.params={id:'910002'};h.route.fullPath='/wms/issues/910002/edit'
  const vm=await open(IssueDetailView)
  expect(h.api.mock.calls.some(([q])=>q.url==='/material-requests/910001')).toBe(true)
  expect(vm.linkedRequest.id).toBe('910001')
  expect(vm.items[0].id).toBe('910021')
  expect(vm.items[0].remainingQty).toBe('100')
  expect(vm.items[0].requestUnitId).toBe('1')
 })
 it('keeps candidates empty and exposes load failure instead of offering unrestricted batch entry',async()=>{
  const vm=await open(IssueDetailView)
  h.api.mockRejectedValue(new Error('库存读取失败'))
  await vm.loadEligibleLotsForMaterials(['1'],'324')
  expect(vm.eligibleLotsByMaterial['1']).toEqual([])
  expect(vm.lotErrors['1']).toContain('库存读取失败')
 })
 it('loads every page and orders by expiry before reservation preference',async()=>{
  const vm=await open(IssueDetailView)
  const rows=[{materialLotId:'910031',lotNo:'2026120001',onHandQty:'1000',availableQty:'1000',unitId:'1',unitName:'克'},
              {materialLotId:'910032',lotNo:'2026120002',onHandQty:'1000',availableQty:'1000',unitId:'1',unitName:'克'}]
  h.api.mockImplementation(async(q:any)=>{
   if(q.url.endsWith('/reservations'))return [{materialLotId:'910031',formulaItemId:'602',status:'ACTIVE',reservedQty:'1000',unitId:'1'}]
   if(q.url==='/wms/inventory')return {items:q.params.page===0?[rows[0]]:[rows[1]],total:2,size:1,page:q.params.page}
   if(q.url==='/wms/material-lots')return {items:[{id:'910031',expiryDate:'2028-01-01'},{id:'910032',expiryDate:'2027-01-01'}],total:2}
   if(q.url.endsWith('/eligibility'))return {eligible:true,reasons:[]}
   return {items:[],total:0}
  })
  await vm.loadEligibleLotsForMaterials(['1'],'324')
  expect(vm.eligibleLotsByMaterial['1'].map((r:any)=>r.lotId)).toEqual(['910032','910031'])
  expect(vm.eligibleLotsByMaterial['1'][1].availableQty).toBe('1000')
 })
 it('keeps the selected request when its owner declines switching an allocated draft',async()=>{
  const declined=vi.fn(()=>false)
  wrapper=mount(MaterialRequestPicker,{props:{modelValue:'910001',beforeChange:declined},shallow:true});await flushPromises()
  await (wrapper.vm as any).choose('910004')
  expect(declined).toHaveBeenCalledWith('910004')
  expect(wrapper.emitted('update:modelValue')).toBeUndefined()
 })
 it('preserves return input through a 409 reload until explicit acknowledgement',async()=>{
  h.route.query={issueId:'910002'}
  const confirmed={...source,status:'CONFIRMED',allowedActions:['RETURN']}
  h.api.mockImplementation(async(q:any)=>{
   if(q.url==='/material-issues/910002')return structuredClone(confirmed)
   if(q.method==='POST')throw conflict()
   if(q.url.startsWith('/wms/material-lots/'))return {id:'910031',materialId:'1',lotNo:'2026120001',materialSnapshot:{materialName:'氯化钾'}}
   return {items:[],total:0}
  })
  const vm=await open(IssueReturnCreateView);vm.itemId='910021';await flushPromises()
  vm.quantity='10';vm.unitId='1';vm.reason='本批配制后未使用余料退回'
  await vm.submit();expect(vm.control.conflict.value).toBe(true)
  confirmed.versionNo=3;await vm.reloadConflict();await flushPromises()
  expect([vm.itemId,vm.quantity,vm.unitId,vm.reason]).toEqual(['910021','10','1','本批配制后未使用余料退回'])
  expect(vm.issue.versionNo).toBe(3);expect(vm.control.conflict.value).toBe(true)
  vm.acknowledgeConflict();expect(vm.control.conflict.value).toBe(false)
 })
 it('blocks an inactive production source before creating a request',async()=>{
  const vm=await open(MaterialRequestDetailView)
  h.api.mockResolvedValue({...batch,status:'COMPLETED'})
  vm.selectBatch('324');await flushPromises()
  vm.items=[{formulaItemId:'602',requestedQty:'100',unitId:'1'}]
  await vm.save()
  expect(h.api.mock.calls.some(([q])=>q.method==='POST')).toBe(false)
  expect(vm.batchReady).toBe(false)
 })
 it('keeps a locally detected saved-request version conflict until read and acknowledgement',async()=>{
  const vm=await requestDraft();let version=4,attempts=0
  const saved={...demand,status:'DRAFT',versionNo:4,items:[{...demand.items[0]}]}
  h.api.mockImplementation(async(q:any)=>{
   if(q.url==='/material-requests'&&q.method==='POST')return structuredClone(saved)
   if(q.url.endsWith('/submit')){if(++attempts===1)throw Error('提交响应中断');return {...saved,status:'SUBMITTED',versionNo:6}}
   if(q.url==='/material-requests/910001')return {...saved,versionNo:version}
   if(q.url==='/main-batches/324')return structuredClone(batch)
   return {items:[],total:0}
  })
  await vm.save('',true);await flushPromises();version=5
  await vm.save('',true)
  expect(vm.control.conflict.value).toBe(true)
  const calls=h.api.mock.calls.length
  await vm.save('',true);expect(h.api.mock.calls).toHaveLength(calls)
  await vm.reloadConflict();expect(vm.control.conflict.value).toBe(true)
  expect(vm.record.versionNo).toBe(5)
  vm.acknowledgeConflict();expect(vm.control.conflict.value).toBe(false)
  await vm.save('',true)
  const submits=h.api.mock.calls.filter(([q])=>q.method==='POST'&&q.url.endsWith('/submit'))
  expect(submits[submits.length-1]![0].data.versionNo).toBe(5)
 })
 it('recovers an uncertain create with its original payload and idempotency key even if input is changed',async()=>{
  const vm=await requestDraft();let attempts=0
  const saved={...demand,status:'DRAFT',versionNo:1,items:[{...demand.items[0]}]}
  h.api.mockImplementation(async(q:any)=>{
   if(q.url==='/material-requests'&&q.method==='POST'){if(++attempts===1)throw Error('创建响应中断');return structuredClone(saved)}
   if(q.url==='/material-requests/910001')return structuredClone(saved)
   if(q.url==='/main-batches/324')return structuredClone(batch)
   return {items:[],total:0}
  })
  await vm.save('',false);expect(vm.editable).toBe(false)
  vm.items[0].requestedQty='90'
  await vm.save('',false);await flushPromises()
  const creates=h.api.mock.calls.filter(([q])=>q.url==='/material-requests'&&q.method==='POST')
  expect(creates).toHaveLength(2)
  expect(creates[1]![0].data).toEqual(creates[0]![0].data)
  expect(creates[1]![0].headers['Idempotency-Key']).toBe(creates[0]![0].headers['Idempotency-Key'])
  expect(vm.record.id).toBe('910001')
  expect(vm.items[0].requestedQty).toBe('100')
 })
 it('allows a corrected create intent after an explicit validation rejection',async()=>{
  const vm=await requestDraft();let attempts=0
  h.api.mockImplementation(async(q:any)=>{
   if(q.url==='/material-requests'&&q.method==='POST'){
    if(++attempts===1)throw Object.assign(new Error('申请字段校验被拒绝'),{isAxiosError:true,response:{status:422,data:{message:'申请字段校验被拒绝'}}})
    return {...demand,status:'DRAFT',versionNo:1,items:[{...demand.items[0],requestedQty:'90'}]}
   }
   if(q.url==='/main-batches/324')return structuredClone(batch)
   return {items:[],total:0}
  })
  await vm.save('',false);expect(vm.editable).toBe(true)
  vm.items[0].requestedQty='90'
  await vm.save('',false)
  const creates=h.api.mock.calls.filter(([q])=>q.url==='/material-requests'&&q.method==='POST')
  expect(creates[1]![0].data.items[0].requestedQty).toBe('90')
  expect(creates[1]![0].headers['Idempotency-Key']).not.toBe(creates[0]![0].headers['Idempotency-Key'])
 })

 it('reconciles server row identities and keeps both local quantities and server-added lines on conflict reload',async()=>{
  h.route.meta.mode='edit';h.route.params={id:'910001'};h.route.fullPath='/wms/requests/910001/edit'
  let latest:any={...demand,status:'DRAFT',versionNo:4,items:[{...demand.items[0]}]}
  h.api.mockImplementation(async(q:any)=>q.url==='/material-requests/910001'?structuredClone(latest):q.url==='/main-batches/324'?structuredClone(batch):{items:[],total:0})
  const vm=await open(MaterialRequestDetailView)
  vm.items[0].requestedQty='90';vm.control.conflict.value=true
  const water={id:'910012',formulaItemId:'603',materialId:'5',materialName:'纯化水',requestedQty:'900',unitId:'3',unitName:'毫升'}
  latest={...latest,versionNo:5,items:[{...demand.items[0]},water]}
  await vm.reloadConflict()
  expect(vm.items.map((i:any)=>[i.id,i.requestedQty])).toEqual([['910011','90'],['910012','900']])
  vm.items=[{...vm.items[0]},{formulaItemId:'603',materialId:'5',requestedQty:'850',unitId:'3'}]
  latest={...latest,versionNo:6}
  await vm.reloadConflict()
  expect(vm.items.map((i:any)=>[i.id,i.requestedQty])).toEqual([['910011','90'],['910012','850']])
  expect(vm.record.versionNo).toBe(6)
  expect(h.api.mock.calls.some(([q])=>q.method==='POST'||q.method==='PUT')).toBe(false)
 })
 it('ignores a request response from a route that is no longer current',async()=>{
  let resolveA!:(value:any)=>void,resolveB!:(value:any)=>void
  const a=new Promise(resolve=>{resolveA=resolve}),b=new Promise(resolve=>{resolveB=resolve})
  h.route.meta.mode='edit';h.route.params={id:'910001'};h.route.fullPath='/wms/requests/910001/edit'
  h.api.mockImplementation(async(q:any)=>{
   if(q.url==='/material-requests/910001')return a
   if(q.url==='/material-requests/910004')return b
   if(q.url==='/main-batches/324')return structuredClone(batch)
   return {items:[],total:0}
  })
  const vm=await open(MaterialRequestDetailView)
  h.route.params={id:'910004'};h.route.fullPath='/wms/requests/910004/edit';await flushPromises()
  resolveB({...demand,id:'910004',requestNo:'202612120002',status:'DRAFT',versionNo:2,items:[{...demand.items[0],id:'910014'}]});await flushPromises()
  expect(vm.record.id).toBe('910004')
  resolveA({...demand,status:'DRAFT',versionNo:1});await flushPromises()
  expect(vm.record.id).toBe('910004')
  expect(vm.items[0].id).toBe('910014')
  expect(vm.control.busy.value).toBe(false)
 })

 it('does not commit an old modal draft after delayed conversion loading and another line is opened',async()=>{
  const vm=await open(IssueDetailView)
  let resolveRules!:(value:any)=>void
  const rules=new Promise<any>(resolve=>{resolveRules=resolve})
  h.api.mockImplementation(async(q:any)=>{
   if(q.url==='/unit-conversions')return rules
   if(q.url==='/units')return {items:[{id:'1',scale:6},{id:'2',scale:6}],total:2}
   return {items:[],total:0}
  })
  vm.items=[allocated('0.05','2'),{...allocated('20','1'),materialLotId:'910032'}]
  vm.openEditLine(0);vm.lineDraft.issuedQty='0.04'
  const checking=vm.confirmLineModal();await flushPromises()
  vm.lineModalOpen=false;vm.openEditLine(1)
  resolveRules({items:[{fromUnitId:'2',toUnitId:'1',materialId:null,factor:'1000'}],total:1})
  await checking;await flushPromises()
  expect(vm.items.map((i:any)=>[i.issuedQty,i.unitId])).toEqual([['0.05','2'],['20','1']])
  expect(vm.editingIndex).toBe(1);expect(vm.lineModalOpen).toBe(true)
 })
 it('does not mutate another issue route when a prior save resumes after unit lookup',async()=>{
  let resolveRules!:(value:any)=>void
  const rules=new Promise<any>(resolve=>{resolveRules=resolve})
  h.route.meta.mode='edit';h.route.params={id:'910002'};h.route.fullPath='/wms/issues/910002/edit'
  h.api.mockImplementation(async(q:any)=>{
   if(q.method)return {...source,id:'910003'}
   if(q.url==='/material-issues/910002')return structuredClone(source)
   if(q.url==='/material-issues/910003')return {...source,id:'910003',issueNo:'202612120002',items:[{...issueLine,id:'910022',issuedQty:'20'}]}
   if(q.url==='/material-requests/910001')return structuredClone(demand)
   if(q.url==='/main-batches/324')return structuredClone(batch)
   if(q.url.endsWith('/reservations'))return []
   if(q.url==='/unit-conversions')return rules
   if(q.url==='/units')return {items:[{id:'1',scale:6},{id:'2',scale:6}],total:2}
   if(q.url==='/wms/inventory')return {items:[{materialLotId:'910031',lotNo:'2026120001',onHandQty:'1000',availableQty:'900',unitId:'1',unitName:'克'}],total:1}
   if(q.url==='/wms/material-lots')return {items:[{id:'910031',expiryDate:'2028-01-01'}],total:1}
   if(q.url.endsWith('/eligibility'))return {eligible:true,reasons:[]}
   return {items:[],total:0}
  })
  const vm=await open(IssueDetailView);vm.items[0].issuedQty='0.05';vm.items[0].unitId='2'
  const saving=vm.save();await flushPromises()
  h.route.params={id:'910003'};h.route.fullPath='/wms/issues/910003/edit';await flushPromises()
  expect(vm.record.id).toBe('910003')
  resolveRules({items:[{fromUnitId:'2',toUnitId:'1',materialId:null,factor:'1000'}],total:1})
  await saving;await flushPromises()
  expect(h.api.mock.calls.some(([q])=>q.method==='POST'||q.method==='PUT')).toBe(false)
 })
 it('requires the existing server eligibility verdict and exposes qualification read failures',async()=>{
  const vm=await open(IssueDetailView);let fail=false
  h.api.mockImplementation(async(q:any)=>{
   if(q.url.endsWith('/reservations'))return []
   if(q.url==='/wms/inventory')return {items:[
    {materialLotId:'910031',lotNo:'2026120001',onHandQty:'1000',availableQty:'0',unitId:'1',unitName:'克'},
    {materialLotId:'910032',lotNo:'2026120002',onHandQty:'1000',availableQty:'1000',unitId:'1',unitName:'克'}],total:2}
   if(q.url==='/wms/material-lots')return {items:[{id:'910031',expiryDate:'2028-01-01',retestDate:'2026-12-01'},{id:'910032',expiryDate:'2028-01-01'}],total:2}
   if(q.url.endsWith('/eligibility')){
    if(fail)throw Error('资格读取失败')
    return q.url.includes('/910031/')?{eligible:false,reasons:['RETEST_DUE']}:{allowed:true}
   }
   return {items:[],total:0}
  })
  await vm.loadEligibleLotsForMaterials(['1'],'324')
  expect(vm.eligibleLotsByMaterial['1']).toEqual([])
  expect(vm.lotErrors['1']).toBe('')
  fail=true;await vm.loadEligibleLotsForMaterials(['1'],'324')
  expect(vm.eligibleLotsByMaterial['1']).toEqual([])
  expect(vm.lotErrors['1']).toContain('资格读取失败')
 })

 it('does not post a return after leaving while the unit conversion is pending',async()=>{
  let resolveRules!:(value:any)=>void
  const rules=new Promise<any>(resolve=>{resolveRules=resolve})
  h.route.query={issueId:'910002'};h.route.fullPath='/wms/returns/create'
  h.api.mockImplementation(async(q:any)=>{
   if(q.method)return {id:'910005'}
   if(q.url==='/material-issues/910002')return {...source,status:'CONFIRMED',allowedActions:['RETURN']}
   if(q.url==='/main-batches/324')return structuredClone(batch)
   if(q.url==='/wms/material-lots/910031')return {id:'910031',materialId:'1',lotNo:'2026120001',materialSnapshot:{materialName:'氯化钾'}}
   if(q.url==='/unit-conversions')return rules
   if(q.url==='/units/1')return {id:'1',scale:6}
   return {items:[],total:0}
  })
  const vm=await open(IssueReturnCreateView);vm.itemId='910021';await flushPromises()
  vm.quantity='0.01';vm.unitId='2';vm.reason='本批配制后未使用余料退回'
  const posting=vm.submit();await flushPromises()
  h.route.fullPath='/wms/returns';wrapper!.unmount();wrapper=undefined
  resolveRules({items:[{fromUnitId:'2',toUnitId:'1',materialId:null,factor:'1000'}],total:1})
  await posting;await flushPromises()
  expect(h.api.mock.calls.some(([q])=>q.method==='POST')).toBe(false)
  expect(h.push).not.toHaveBeenCalled()
 })
 it('does not resume request submission after leaving during recovery status lookup',async()=>{
  const vm=await requestDraft();let submissions=0,recovering=false,resolveLatest!:(value:any)=>void
  const latest=new Promise<any>(resolve=>{resolveLatest=resolve})
  const saved={...demand,status:'DRAFT',versionNo:4,items:[{...demand.items[0]}]}
  h.api.mockImplementation(async(q:any)=>{
   if(q.url==='/material-requests'&&q.method==='POST')return structuredClone(saved)
   if(q.url.endsWith('/submit')){if(++submissions===1)throw Error('提交响应中断');return {...saved,status:'SUBMITTED',versionNo:5}}
   if(q.url==='/material-requests/910001')return recovering?latest:structuredClone(saved)
   if(q.url==='/main-batches/324')return structuredClone(batch)
   return {items:[],total:0}
  })
  await vm.save('',true);await flushPromises()
  recovering=true;const retry=vm.save('',true);await flushPromises()
  h.route.fullPath='/wms/requests';wrapper!.unmount();wrapper=undefined
  resolveLatest(structuredClone(saved));await retry;await flushPromises()
  expect(submissions).toBe(1)
  expect(h.api.mock.calls.filter(([q])=>q.method==='POST'&&q.url==='/material-requests')).toHaveLength(1)
 })

 it('preserves the draft reason and quantities when a conflict refresh fails',async()=>{
  h.route.meta.mode='edit';h.route.params={id:'910001'};h.route.fullPath='/wms/requests/910001/edit'
  h.api.mockImplementation(async(q:any)=>q.url==='/material-requests/910001'?{...demand,status:'DRAFT',versionNo:4}:q.url==='/main-batches/324'?structuredClone(batch):{items:[],total:0})
  const vm=await open(MaterialRequestDetailView)
  vm.items[0].requestedQty='90';vm.reason='核对生产领料数量与已保存明细';vm.control.conflict.value=true
  h.api.mockRejectedValue(new Error('最新申请读取失败'))
  await vm.reloadConflict()
  expect(vm.reason).toBe('核对生产领料数量与已保存明细')
  expect(vm.items[0].id).toBe('910011');expect(vm.items[0].requestedQty).toBe('90')
  expect(vm.control.conflict.value).toBe(true);expect(vm.reloaded).toBe(false)
  expect(vm.control.error.value).toContain('最新申请读取失败')
  expect(h.api.mock.calls.some(([q])=>q.method==='POST'||q.method==='PUT')).toBe(false)
 })

})
