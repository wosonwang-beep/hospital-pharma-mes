import {beforeEach,afterEach,it,expect,vi} from 'vitest'
import {mount,flushPromises} from '@vue/test-utils'
import {reactive,defineComponent,h} from 'vue'
import '../production/productionModel'
import Command from './QualityCommandForm.vue'
import Detail from './ProductionQualityDetail.vue'
const s=vi.hoisted(()=>({leave:vi.fn(),update:vi.fn(),api:vi.fn(),route:{} as any,discard:vi.fn()}))
vi.mock('vue-router',()=>({useRoute:()=>s.route,useRouter:()=>({push:vi.fn(),replace:vi.fn()}),onBeforeRouteLeave:s.leave,onBeforeRouteUpdate:s.update}))
vi.mock('../../api/http',()=>({api:s.api,errorMessage:(e:Error)=>e.message,idempotencyKey:()=> 'quality-draft-request'}))
vi.mock('../../stores/auth',()=>({useAuthStore:()=>({can:()=>true,identity:{userId:'11568'}})}))
let wrapper:ReturnType<typeof mount>
beforeEach(()=>{vi.clearAllMocks();s.route=reactive({params:{id:'582'},query:{},meta:{resource:'production-plans',mode:'view'},fullPath:'/quality/production-plans/582'});s.api.mockResolvedValue({id:'582',mainBatchId:'582',productId:'2',status:'DRAFT',versionNo:1});s.discard.mockReturnValue(false)})
afterEach(()=>{wrapper?.unmount();vi.restoreAllMocks()})
async function command(){wrapper=mount(Command,{shallow:true,props:{schemaName:'BatchEdit',url:'/main-batches/582',source:{id:'582',versionNo:1},initialValue:{plannedQty:'400000'}}});await flushPromises();return wrapper.vm as any}
it('blocks departure during a pending command even when no fields changed',async()=>{const vm=await command();vm.busy=true;expect(s.leave.mock.calls[0]![0]()).toBe(false)})
it('registers same-component record-change protection and preserves rejected input',async()=>{const vm=await command();vm.form.reason='核对喉咽茶合剂计划数量';vi.spyOn(window,'confirm').mockReturnValue(false);expect(s.update).toHaveBeenCalledTimes(1);const guard=s.update.mock.calls[0]![0];expect(guard({fullPath:'/quality/production-plans/655'},{fullPath:s.route.fullPath})).toBe(false);expect(vm.form.reason).toBe('核对喉咽茶合剂计划数量')})
it('checks pending signing credentials before leaving',async()=>{const vm=await command();vm.password='credential-only';const confirm=vi.spyOn(window,'confirm').mockReturnValue(false);expect(s.leave.mock.calls[0]![0]()).toBe(false);expect(confirm).toHaveBeenCalledOnce()})
it('allows a clean non-busy form to leave without confirmation',async()=>{await command();const confirm=vi.spyOn(window,'confirm');expect(s.leave.mock.calls[0]![0]()).toBe(true);expect(confirm).not.toHaveBeenCalled()})
it('parent action switching consults the mounted draft before replacing its command',async()=>{
 const Child=defineComponent({name:'QualityCommandForm',setup(_,ctx){ctx.expose({confirmDiscard:s.discard});return()=>h('div','current-draft')}})
 wrapper=mount(Detail,{shallow:true,global:{stubs:{QualityCommandForm:Child}}});await flushPromises();const vm=wrapper.vm as any
 vm.selected='approve';await flushPromises();expect(wrapper.findComponent(Child).exists()).toBe(true)
 vm.openAction('results');expect(s.discard).toHaveBeenCalledOnce();expect(vm.selected).toBe('approve')
})
it('cancellation clears signing state only after discard is approved',async()=>{const vm=await command();vm.form.reason='核对喉咽茶合剂计划数量';vm.password='credential-only';vi.spyOn(window,'confirm').mockReturnValue(false);vm.cancel();expect(wrapper.emitted('cancel')).toBeUndefined();expect(vm.form.reason).toBe('核对喉咽茶合剂计划数量');expect(vm.password).toBe('credential-only')})
