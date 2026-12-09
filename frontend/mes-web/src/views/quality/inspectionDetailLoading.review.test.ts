import {afterEach,beforeEach,describe,expect,it,vi} from 'vitest'
import {reactive,nextTick} from 'vue'
import {mount,flushPromises} from '@vue/test-utils'
import IncomingDetailView from './IncomingDetailView.vue'
import FinishedDetailView from '../finished/FinishedDetailView.vue'

const state=vi.hoisted(()=>({route:null as any,api:vi.fn()}))
vi.mock('vue-router',()=>({useRoute:()=>state.route,useRouter:()=>({push:vi.fn(),replace:vi.fn()}),onBeforeRouteLeave:vi.fn(),onBeforeRouteUpdate:vi.fn()}))
vi.mock('../../api/http',()=>({api:state.api,idempotencyKey:()=> 'request-sequence-check',errorMessage:(e:Error)=>e.message}))
vi.mock('../../stores/auth',()=>({useAuthStore:()=>({can:()=>false,identity:null})}))
let wrapper:any
afterEach(()=>{wrapper?.unmount();wrapper=null})
beforeEach(()=>state.api.mockReset())
function deferred(){let resolve!:(v:any)=>void,reject!:(e:Error)=>void;const promise=new Promise((a,b)=>{resolve=a;reject=b});return {promise,resolve,reject}}
const stubs=['IncomingDocument','IncomingFacts','IncomingFormFields','IncomingReferencePicker','ProductionDeviationControls','ProductionSampleControls','BatchPrintButton','ReadReference','FinishedReferencePicker','TableOverflowHint','ACard','AAlert','AButton','ATag','ASpace','AModal','AInputPassword']

// Transport-order checks use technical ID-only response fragments, not valid business records,
// laboratory results, signatures or acceptance fixtures. No actual HTTP or DEV records are used.
for(const [label,component,resource] of [['原料报告',IncomingDetailView,'inspection-reports'],['成品报告',FinishedDetailView,'reports']] as const){
 describe(label+'读取顺序',()=>{
  function open(){state.route=reactive({meta:{resource,mode:'view'},params:{id:'98'},query:{},fullPath:'/reports/98'});wrapper=mount(component,{shallow:true,global:{stubs:Object.fromEntries(stubs.map(s=>[s,true]))}})}
  async function move(){state.route.params.id='99';state.route.fullPath='/reports/99';await nextTick()}
  it('ignores an earlier response that arrives after the current response',async()=>{
   const old=deferred(),current=deferred();state.api.mockReturnValueOnce(old.promise).mockReturnValueOnce(current.promise);open();await move()
   current.resolve({id:'99'});await flushPromises();old.resolve({id:'98'});await flushPromises()
   expect(wrapper.vm.record.id).toBe('99')
  })
  it('clears the previous document when the next document cannot load',async()=>{
   state.api.mockResolvedValueOnce({id:'98'}).mockRejectedValueOnce(new Error('读取失败'));open();await flushPromises();await move();await flushPromises()
   expect(wrapper.vm.record?.id).toBeUndefined();expect(wrapper.vm.error).toBe('读取失败')
  })
  it('does not let an obsolete failure end loading or overwrite the current page',async()=>{
   const old=deferred(),current=deferred();state.api.mockReturnValueOnce(old.promise).mockReturnValueOnce(current.promise);open();await move()
   old.reject(new Error('旧请求失败'));await flushPromises();expect(wrapper.vm.busy).toBe(true);expect(wrapper.vm.error).toBe('')
   current.resolve({id:'99'});await flushPromises();expect(wrapper.vm.busy).toBe(false);expect(wrapper.vm.record.id).toBe('99')
  })
 })
}
