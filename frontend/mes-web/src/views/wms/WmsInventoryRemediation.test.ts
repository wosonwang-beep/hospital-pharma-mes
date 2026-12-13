import {afterEach,beforeEach,expect,it,vi} from 'vitest'
import {reactive} from 'vue'
import {mount,flushPromises} from '@vue/test-utils'
import MaterialLot from './MaterialLotView.vue'
import InventoryList from './WmsManagementListView.vue'
import Lineage from './MaterialLotLineage.vue'

const s=vi.hoisted(()=>({route:{} as any,api:vi.fn(),can:vi.fn(),replace:vi.fn(),push:vi.fn()}))
vi.mock('vue-router',()=>({useRoute:()=>s.route,useRouter:()=>({replace:s.replace,push:s.push,back:vi.fn()}),onBeforeRouteLeave:vi.fn()}))
vi.mock('../../api/http',()=>({api:s.api,errorMessage:(e:Error)=>e.message,idempotencyKey:()=> 'inventory-recovery-command'}))
vi.mock('../../stores/auth',()=>({useAuthStore:()=>({can:s.can})}))

// In-memory read projections reproduce the reviewed quantities; no DEV record or quality evidence is created.
const lot={id:'25',materialId:'7',lotNo:'PW-20261007',receiptItemId:'24',versionNo:3,qualityStatus:'RELEASED',inventoryStatus:'AVAILABLE',expiryDate:'2026-10-14',allowedActions:['FREEZE'],materialSnapshot:{materialName:'纯化水',materialCode:'PW',baseUnitId:'3',baseUnitName:'mL'}}
const receipt={id:'11',receiptNo:'202610070001',recordStatus:'APPROVED',receivedAt:'2026-10-07T06:00:00Z',items:[{id:'24',materialLotId:'25',receivedQty:'200000.000000',unitId:'3'}]}
const buckets=[{materialLotId:'25',locationId:'8',containerId:'',unitId:'3',quantity:'2040.000000'},{materialLotId:'25',locationId:'9',containerId:'',unitId:'3',quantity:'197060.000000'}]
const inventory={materialLotId:'25',lotNo:lot.lotNo,materialName:'纯化水',materialCode:'PW',onHandQty:'199100.000000',reservedQty:'900.000000',availableQty:'198200.000000',unitName:'mL',qualityStatus:'RELEASED',inventoryStatus:'AVAILABLE',locationBalances:[]}
const passthrough={template:'<section><slot/><slot name="action"/></section>'}
const alert={props:['message'],template:'<div role="alert">{{message}}<slot name="action"/></div>'}
const table={props:['columns','dataSource'],template:'<table><tbody><tr v-for="record in dataSource"><td v-for="column in columns"><slot name="bodyCell" :column="column" :record="record"/></td></tr></tbody></table>'}
const stubs={ACard:passthrough,ATabs:passthrough,ATabPane:passthrough,ASpace:passthrough,AAlert:alert,ATable:table,ReadReference:{props:['field','value'],template:'<span>{{field}}:{{value}}</span>'}}
let w:ReturnType<typeof mount>|undefined
const vm=()=>w!.vm as any
async function open(component:any,props?:any){w=mount(component,{shallow:true,props,global:{stubs}});await flushPromises()}
beforeEach(()=>{
 vi.clearAllMocks();s.can.mockReturnValue(true)
 s.route=reactive({params:{id:'25'},meta:{resource:'inventory'},query:{},fullPath:'/wms/material-lots/25'})
 s.replace.mockImplementation(async({query}:any)=>{s.route.query=query})
 s.api.mockImplementation(async({url,params}:any)=>{
  if(url==='/wms/material-lots/25')return structuredClone(lot)
  if(url==='/inventory')return {items:structuredClone(buckets),total:2,page:params?.page??0,size:20}
  if(url==='/wms/inventory')return {items:[structuredClone(inventory)],total:1,page:0,size:20}
  if(url==='/trace')return {nodes:[],edges:[]}
  throw Error('Unexpected authorized read: '+url)
 })
})
afterEach(()=>{w?.unmount();w=undefined;vi.restoreAllMocks()})

it('a fresh adjustment cannot inherit a cancelled move destination or reason',async()=>{
 await open(MaterialLot)
 vm().record={...lot,allowedActions:['MOVE','ADJUST'],expiryDate:'2027-10-14'}
 vm().selectStock(buckets[0],'MOVE');vm().toLocationId='9';vm().toContainerId='12';vm().reason='核对纯化水存放库位';vm().quantity='100'
 vm().operationOpen=false
 vm().selectStock(buckets[1],'ADJUST')
 expect(vm().reason).toBe('');expect(vm().toLocationId).toBe('');expect(vm().toContainerId).toBe('');expect(vm().quantity).toBe('')
 expect(vm().locationId).toBe('9');expect(vm().unitId).toBe('3')
 expect(s.api.mock.calls.some(([r])=>r.method==='POST')).toBe(false)
})

it('reloading the same material lot retains the received quantity until its source is reread',async()=>{
 await open(MaterialLot);vm().useReceiving(structuredClone(receipt))
 expect(vm().receiptItem.receivedQty).toBe('200000.000000')
 await vm().load()
 expect(vm().receiptItem?.receivedQty).toBe('200000.000000')
 expect(vm().receiving.receivedAt).toBe(receipt.receivedAt)
 expect(vm().stock.items.map((r:any)=>r.quantity)).toEqual(['2040.000000','197060.000000'])
})

it('without trace permission the source limitation is explicit and inventory reads still work',async()=>{
 s.can.mockImplementation(p=>p!=='trace:view')
 await open(MaterialLot)
 expect(w!.text()).toContain('原收货信息需收货及追溯查询权限')
 expect(vm().stock.total).toBe(2)
 expect(s.api.mock.calls.some(([r])=>r.url==='/trace'||r.url==='/wms/receipts')).toBe(false)
})

it('frozen base-unit labels remain visible without master unit permission',async()=>{
 s.can.mockImplementation(p=>p!=='master:uom:view')
 await open(MaterialLot)
 const cells=w!.findAll('tbody tr')[0]!.findAll('td')
 expect(cells[3]!.text()).toBe('mL')
 expect(s.api.mock.calls.some(([r])=>r.url.startsWith('/units'))).toBe(false)
})

it('a failed new inventory query identifies the retained results as the previous successful scope',async()=>{
 s.route.query={keyword:'纯化水'}
 await open(InventoryList)
 vm().filters.keyword='氯化钾'
 s.api.mockRejectedValue(Error('库存查询暂时不可用'))
 await vm().load()
 expect(vm().data.items[0].materialName).toBe('纯化水')
 expect(s.route.query.keyword).toBe('氯化钾')
 expect(w!.text()).toContain('仍显示上次成功查询')
 expect(w!.text()).toContain('纯化水')
})

it('a source receipt record status is reused by its lineage row',async()=>{
 const node={type:'RECEIPT',id:'11',label:'RECEIPT 11',status:null}
 s.api.mockImplementation(async({url}:any)=>url==='/trace'?{nodes:[node],edges:[]}:structuredClone(receipt))
 await open(Lineage,{lotId:'25',types:['RECEIPT']})
 expect(vm().nodeStatus(node)).toBe('APPROVED')
 expect(w!.findAll('tbody tr')[0]!.findAll('td')[2]!.text()).toBe('已批准')
 expect(vm().description(node)).toBe('202610070001')
})

it('a signature source link follows its actual existing trace edge',async()=>{
 const nodes=[{type:'SAMPLING_TASK',id:'31',label:'SAMPLING_TASK 31'},{type:'SIGNATURE',id:'91',label:'Signature 91'}]
 const edges=[{sourceType:'SAMPLING_TASK',sourceId:'31',targetType:'SIGNATURE',targetId:'91',relation:'SIGNED_EVIDENCE'}]
 s.api.mockImplementation(async({url}:any)=>url==='/trace'?{nodes,edges}:{id:'31',samplingTaskNo:'202610080001',status:'COMPLETED'})
 await open(Lineage,{lotId:'25',types:['SIGNATURE']})
 expect(vm().destination(nodes[1])).toBe('/quality/sampling-tasks/31')
 s.can.mockImplementation(p=>p!=='qms:sampling:view')
 expect(vm().destination(nodes[1])).toBeUndefined()
})
