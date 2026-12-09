import {afterEach,beforeEach,expect,it,vi} from 'vitest'
import {reactive} from 'vue'
import {flushPromises,mount} from '@vue/test-utils'
import {Alert,Button,Card,Space,Tag} from 'ant-design-vue'
import Detail from './ProductionDetailView.vue'

const s=vi.hoisted(()=>({route:{} as any,api:vi.fn(),can:vi.fn(),push:vi.fn(),replace:vi.fn(),leave:vi.fn(),update:vi.fn()}))
vi.mock('vue-router',()=>({useRoute:()=>s.route,useRouter:()=>({push:s.push,replace:s.replace}),onBeforeRouteLeave:s.leave,onBeforeRouteUpdate:s.update}))
vi.mock('../../api/http',()=>({api:s.api,errorMessage:(e:Error)=>e.message,idempotencyKey:()=> 'order-edit-boundary-request'}))
vi.mock('../../stores/auth',()=>({useAuthStore:()=>({can:s.can})}))
// Exact current read-only DTO projections: see private-data-audit/production-order-review-20261208.
// Product1 KCL30, volume unit3/ml, 1000ml (1L). All mutations below are memory only.
const legacy={id:'18',orderNo:'PO-KCL-20261008-003',productId:'1',plannedQty:'1000.000000',unitId:'3',plannedDate:'2026-10-08',status:'DRAFT',versionNo:0,allowedActions:['EDIT']}
const internal={...legacy,id:'325',orderNo:'INTERNAL:6c75f9dc26c6cc5883306600757727cedafbdc605695748af4c8d5dbf70dffeb',plannedDate:'2026-10-13',versionNo:1,allowedActions:[]}
const reason='核对氯化钾溶液历史订单计划日期'
let wrapper:ReturnType<typeof mount>|undefined
// Match the real Pinia identity ref: revocation changes reactive state, not a mock function implementation.
const permission=reactive({update:true})
const vm=()=>wrapper!.vm as any
const writes=()=>s.api.mock.calls.filter(([r])=>r.method&&r.method!=='GET')
async function open(row=legacy,mode='view'){
 s.route=reactive({meta:{resource:'orders',mode},params:{id:row.id},query:{keyword:'氯化钾',page:'1'},fullPath:`/production/orders/${row.id}${mode==='edit'?'/edit':''}`})
 s.api.mockResolvedValue(structuredClone(row))
 wrapper=mount(Detail,{global:{components:{AAlert:Alert,AButton:Button,ACard:Card,ASpace:Space,ATag:Tag},stubs:{IncomingFormFields:{props:['modelValue','schema','context','disabled','prefix'],template:'<div class="order-fields-probe" />'},IncomingFacts:true,ReadReference:true,BatchOverview:true,BatchQualityControls:true}}})
 await flushPromises()
}
beforeEach(()=>{vi.clearAllMocks();s.api.mockReset();permission.update=true;s.can.mockImplementation(()=>permission.update);s.replace.mockResolvedValue(undefined)})
afterEach(()=>{wrapper?.unmount();wrapper=undefined})
it('internal order detail does not advertise an independently forbidden edit',async()=>{
 await open(internal)
 expect(wrapper!.findAll('button').map(b=>b.text().replace(/\s/g,''))).not.toContain('编辑')
 expect(wrapper!.text()).toContain('1000.000000')
})
it('direct internal edit address returns to its own read-only detail with query context',async()=>{
 await open(internal,'edit')
 expect(wrapper!.find('.order-fields-probe').exists()).toBe(false)
 expect(s.replace).toHaveBeenCalledWith({path:'/production/orders/325',query:{keyword:'氯化钾',page:'1'}})
})
it('internal order cannot submit even if its handler receives an in-memory draft',async()=>{
 await open(internal,'edit');s.api.mockClear();vm().form={...internal,reason};await vm().save()
 expect(writes()).toEqual([])
})
it('permitted legacy draft retains its edit entry',async()=>{
 await open();expect(wrapper!.findAll('button').map(b=>b.text().replace(/\s/g,''))).toContain('编辑')
})
it('entering legacy edit preserves the list filter and page for its return path',async()=>{
 await open();const edit=wrapper!.findAll('button').find(b=>b.text().replace(/\s/g,'')==='编辑')!;await edit.trigger('click')
 expect(s.push).toHaveBeenCalledWith({path:'/production/orders/18/edit',query:{keyword:'氯化钾',page:'1'}})
})
it('permitted legacy edit preserves the existing PUT and authored quantity/unit/date',async()=>{
 await open(legacy,'edit');expect(wrapper!.find('.order-fields-probe').exists()).toBe(true)
 vm().form={...legacy,plannedDate:'2026-10-09',reason};s.api.mockClear();await vm().save()
 expect(writes()).toHaveLength(1)
 expect(writes()[0]![0]).toMatchObject({url:'/production-orders/18',method:'PUT',data:{orderNo:legacy.orderNo,productId:'1',plannedQty:'1000.000000',unitId:'3',plannedDate:'2026-10-09',reason,versionNo:0}})
})
it('server edit revocation blocks an already-open draft without overwriting its values',async()=>{
 await open(legacy,'edit');vm().form={...legacy,reason};vm().record.allowedActions=[];await flushPromises();s.api.mockClear();await vm().save()
 expect(writes()).toEqual([]);expect(vm().form.reason).toBe(reason)
})
it('actor edit revocation blocks an already-open draft at submission time',async()=>{
 await open(legacy,'edit');vm().form={...legacy,reason};permission.update=false;s.api.mockClear();await vm().save()
 expect(writes()).toEqual([]);expect(vm().form.plannedQty).toBe('1000.000000')
})
it('non-draft negative state cannot enter editing even with an obsolete EDIT flag',async()=>{
 await open({...legacy,status:'COMPLETED'},'edit');expect(wrapper!.find('.order-fields-probe').exists()).toBe(false)
 s.api.mockClear();await vm().save();expect(writes()).toEqual([])
})
