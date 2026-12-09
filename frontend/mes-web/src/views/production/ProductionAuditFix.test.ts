import {afterEach,beforeEach,expect,it,vi} from 'vitest'
import {reactive} from 'vue'
import {mount,flushPromises} from '@vue/test-utils'
import ProductionDetail from './ProductionDetailView.vue'
import Workbench from './ExecutionWorkbench.vue'
import Overview from './ExecutionOverview.vue'
import List from './ProductionListView.vue'
import BatchOverview from './BatchOverview.vue'
import QualityActions from '../quality/FunctionalQualityActions.vue'
import RequestDetail from '../wms/MaterialRequestDetailView.vue'
import IssueDetail from '../wms/IssueDetailView.vue'
import QualityCommand from '../quality/QualityCommandForm.vue'
import Balance from '../quality/MaterialBalanceView.vue'
const s=vi.hoisted(()=>({route:{} as any,api:vi.fn(),can:vi.fn(),leave:vi.fn(),update:vi.fn(),push:vi.fn()}))
vi.mock('vue-router',()=>({useRoute:()=>s.route,useRouter:()=>({push:s.push,replace:vi.fn(),back:vi.fn()}),onBeforeRouteLeave:s.leave,onBeforeRouteUpdate:s.update}))
vi.mock('../../api/http',()=>({api:s.api,errorMessage:(e:Error)=>e.message,idempotencyKey:()=> 'production-audit-request'}))
vi.mock('../../stores/auth',()=>({useAuthStore:()=>({can:s.can})}))
const item={formulaItemId:'1',materialId:'6',requiredQty:'96.000000',unitId:'2'}
const snapshot={prescription:{prescriptionId:'2',items:[item]},process:{formula:{items:[{...item,formulaItemId:'204'}]},route:{operations:[]}},materials:[{id:'6',materialName:'威灵仙',baseUnitId:'2'}]}
const batch={id:'582',batchNo:'HYTEA-20261109-001',productId:'2',unitId:'3',plannedQty:'400000',status:'RELEASED',versionNo:1,processSnapshot:{snapshot},allowedActions:['RESERVATIONS']}
let w:ReturnType<typeof mount>|undefined
const vm=()=>w!.vm as any
async function open(component:any,props?:any){w=mount(component,{shallow:true,props});await flushPromises()}
beforeEach(()=>{vi.clearAllMocks();s.can.mockReturnValue(true);s.route=reactive({params:{id:'582'},meta:{resource:'batches',mode:'view'},query:{},fullPath:'/production/batches/582'});s.api.mockImplementation(async({url}:any)=>url==='/main-batches/582'?structuredClone(batch):url.startsWith('/execution-units/')&&!url.endsWith('/operations')&&!url.endsWith('/weighings')&&!url.endsWith('/material-charges')&&!url.endsWith('/forms')?{id:'515',mainBatchId:'582',status:'READY',versionNo:0}:url==='/main-batches'?{items:[batch],total:1}:[])})
afterEach(()=>{w?.unmount();w=undefined;vi.restoreAllMocks()})
it('reservation picker receives frozen prescription identifiers and quantities',async()=>{await open(ProductionDetail);expect(vm().formContext.formulaItems[0]).toMatchObject(item)})
it('weighing uses frozen prescription instead of legacy process formula',async()=>{await open(Workbench);expect(vm().formContext.formulaItems[0]).toMatchObject(item)})
it('request picker reads the same frozen prescription',async()=>{s.route.meta.mode='create';await open(RequestDetail);vm().mainBatchId='582';await flushPromises();expect(vm().formulas[0]).toMatchObject({...item,materialName:'威灵仙'})})
it('direct issue picker reads the same frozen prescription',async()=>{s.route.meta.mode='create';await open(IssueDetail);vm().mainBatchId='582';await flushPromises();expect(vm().formulaItems[0]).toMatchObject(item)})
it('execution frozen recipe display uses prescription items',async()=>{await open(Overview,{execution:{id:'515',mainBatchId:'582'},batch,operations:[],weighings:[],charges:[],forms:[],actions:()=>[]});expect(vm().frozenFormula[0]).toMatchObject(item)})
it('empty current prescription never falls back to obsolete process items',async()=>{await open(Workbench);vm().batch.processSnapshot.snapshot.prescription.items=[];await flushPromises();expect(vm().formContext.formulaItems).toEqual([])})
it('historical snapshot without prescription still uses frozen process formula',async()=>{await open(Workbench);delete vm().batch.processSnapshot.snapshot.prescription;await flushPromises();expect(vm().formContext.formulaItems[0].formulaItemId).toBe('204')})
it('rejecting same-page command switch preserves planned quantity and reason',async()=>{await open(ProductionDetail);vm().form={plannedQty:'400000',reason:'核对喉咽茶合剂计划数量'};vi.spyOn(window,'confirm').mockReturnValue(false);vm().open('release');expect(vm().selected).toBe('');expect(vm().form.plannedQty).toBe('400000')})
it('busy production command cannot replace the current draft',async()=>{await open(ProductionDetail);vm().busy=true;vm().form={reason:'核对喉咽茶合剂计划数量'};vm().open('release');expect(vm().selected).toBe('')})
it('changing material lot immediately invalidates previous eligibility and stock',async()=>{await open(Workbench);vm().form={materialLotId:'1121'};await flushPromises();vm().eligibility={materialLotId:'1121'};vm().stock={items:[{materialLotId:'1121'}]};vm().form.materialLotId='1122';await flushPromises();expect(vm().eligibility).toBeNull();expect(vm().stock).toBeNull()})
it('an obsolete lot response cannot restore stale eligibility',async()=>{await open(Workbench);let resolve!:(x:any)=>void;s.api.mockImplementation(()=>new Promise(r=>{resolve=r}));vm().form={materialLotId:'1121'};await flushPromises();const pending=vm().checkLot();vm().form.materialLotId='1122';await flushPromises();resolve({materialLotId:'1121'});await pending;expect(vm().eligibility).toBeNull();expect(vm().stock).toBeNull()})
it('clearance command switch preserves reason when discard is declined',async()=>{await open(QualityActions,{kind:'operation',row:{id:'779',status:'READY',versionNo:0,clearanceRequired:true,equipmentUsages:[],ipcInstances:[],clearanceRecords:[]}});vm().open('record-clearance');vm().reason='核对水提投料前清场范围';vi.spyOn(window,'confirm').mockReturnValue(false);vm().open('review-clearance');expect(vm().action).toBe('record-clearance');expect(vm().reason).toBe('核对水提投料前清场范围')})
it('production list distinguishes issued production from QA release',async()=>{await open(List);expect(vm().stateLabel('RELEASED')).toBe('已下达');expect(vm().stateLabel('QA_RELEASED')).toBe('已 QA 放行')})
it('batch overview displays Shanghai date at UTC midnight boundary',async()=>{await open(BatchOverview,{record:batch,executions:[],reservations:[]});expect(vm().date('2026-11-12T23:01:00Z')).toBe('2026/11/13');expect(vm().date('2026-11-12')).toBe('2026-11-12')})
it('execution entry requires the route permission as well as operation visibility',async()=>{await open(BatchOverview,{record:batch,executions:[{id:'515',status:'READY'}],reservations:[]});s.can.mockImplementation(p=>p==='mes:operation:view');vm().enterExecution();expect(s.push).not.toHaveBeenCalled()})
it('WMS conflict reload retains requested quantities and requires explicit acknowledgement',async()=>{
 const request={id:'582',requestNo:'LL-HYTEA-20261109-001',mainBatchId:'582',status:'DRAFT',versionNo:1,items:[{id:'1',formulaItemId:'1',materialId:'6',materialName:'威灵仙',requestedQty:'96',unitId:'2'}]}
 s.route.meta.mode='edit';s.api.mockImplementation(async({url}:any)=>url.startsWith('/material-requests/')?structuredClone(request):batch)
 await open(RequestDetail);vm().items[0].requestedQty='48';vm().reason='分批领取威灵仙用于水提投料';request.versionNo=2
 await vm().reloadConflict();expect(vm().items[0].requestedQty).toBe('48');expect(vm().reason).toBe('分批领取威灵仙用于水提投料');expect(vm().record.versionNo).toBe(2);expect(vm().control.conflict.value).toBe(true)
 vm().acknowledgeConflict();expect(vm().control.conflict.value).toBe(false)
})
it('failed WMS reload preserves draft and keeps submission blocked',async()=>{
 s.route.meta.mode='create';await open(RequestDetail);vm().items=[{formulaItemId:'1',requestedQty:'48',unitId:'2'}];vm().reason='分批领取威灵仙用于水提投料';s.route.meta.mode='edit';s.api.mockRejectedValue(new Error('读取失败'))
 await vm().reloadConflict();expect(vm().items[0].requestedQty).toBe('48');expect(vm().reloaded).toBe(false);expect(vm().control.conflict.value).toBe(true)
})
it('quality conflict reload preserves draft, clears credentials and binds version only after review',async()=>{
 const source={...batch};await open(QualityCommand,{schemaName:'BatchEdit',url:'/main-batches/582',source,initialValue:{plannedQty:'400000'},reload:async()=>{await w!.setProps({source:{...source,versionNo:2}})}})
 vm().form.reason='核对喉咽茶合剂计划数量';vm().password='credential-only';vm().signatureOpen=true;vm().conflict=true
 await vm().reloadConflict();expect(vm().form.reason).toBe('核对喉咽茶合剂计划数量');expect(vm().password).toBe('');expect(vm().signatureOpen).toBe(false);expect(vm().conflict).toBe(true);expect(vm().form.versionNo).toBe(1)
 vm().acknowledgeConflict();expect(vm().form.versionNo).toBe(2);expect(vm().conflict).toBe(false);expect(s.api.mock.calls.some(([r])=>r.method==='POST')).toBe(false)
})
it('failed quality reload never acknowledges a new version',async()=>{
 await open(QualityCommand,{schemaName:'BatchEdit',url:'/main-batches/582',source:batch,reload:async()=>{throw Error('读取失败')}});vm().conflict=true;vm().form.reason='核对喉咽茶合剂计划数量';await vm().reloadConflict();vm().acknowledgeConflict();expect(vm().conflict).toBe(true);expect(vm().form.reason).toBe('核对喉咽茶合剂计划数量')
})
it('balance context distinguishes versions and reads the frozen unit',async()=>{await open(Balance);const row={calculationVersion:2,calculatedAt:'2026-11-12T06:19:36.973Z',ruleSnapshot:{unitId:'2',checkPoint:'BATCH_COMPLETE',balanceCode:'INPUT_MATERIAL_BALANCE'}};expect(vm().unitId(row)).toBe('2');expect(vm().ruleContext(row)).toContain('第 2 次');expect(vm().ruleContext(row)).toContain('2026/11/12 14:19');expect(vm().ruleName(row)).toBe('投料物料平衡')})
it('completed execution does not advertise creation of new weighing or charges',async()=>{s.route.meta.mode='weighing';await open(Workbench);vm().execution.status='COMPLETED';await flushPromises();expect(w!.text()).not.toContain('新增称量');s.route.meta.mode='charge';await flushPromises();expect(w!.text()).not.toContain('新增投料')})
it('actual quality child prevents operation switch and parent departure with unfinished input',async()=>{
 const operation={id:'779',executionUnitId:'628',operationSeq:1,status:'READY',versionNo:0,clearanceRequired:true,equipmentUsages:[],ipcInstances:[],clearanceRecords:[]}
 w=mount(Overview,{props:{execution:{id:'628',mainBatchId:'655'},batch:null,operations:[operation,{...operation,id:'780',operationSeq:2}],weighings:[],charges:[],forms:[],actions:()=>[]},global:{stubs:{IncomingFacts:true}}});await flushPromises()
 const child=w.findComponent(QualityActions).vm as any;child.open('record-clearance');child.reason='核对水提投料前清场范围';vi.spyOn(window,'confirm').mockReturnValue(false)
 vm().choose({id:'780'});expect(vm().active.id).toBe('779');expect(vm().confirmDiscard()).toBe(false);expect(child.reason).toBe('核对水提投料前清场范围')
})
it('clearance reload keeps reason but clears signing credentials and waits for review',async()=>{
 const operation={id:'779',executionUnitId:'628',versionNo:0,status:'READY',clearanceRequired:true,equipmentUsages:[],ipcInstances:[],clearanceRecords:[]};await open(QualityActions,{kind:'operation',row:operation});vm().open('record-clearance');vm().reason='核对水提投料前清场范围';vm().password='credential-only';vm().conflict=true;s.api.mockResolvedValue([{...operation,versionNo:1}]);await vm().reloadConflict();expect(vm().reason).toBe('核对水提投料前清场范围');expect(vm().password).toBe('');expect(vm().conflict).toBe(true);expect(vm().data.versionNo).toBe(1);vm().acknowledgeConflict();expect(vm().conflict).toBe(false)
})
