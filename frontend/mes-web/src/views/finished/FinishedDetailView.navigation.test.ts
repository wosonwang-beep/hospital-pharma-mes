import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import {defineComponent} from 'vue'
import {createMemoryHistory, createRouter, RouterView} from 'vue-router'
import {flushPromises, mount} from '@vue/test-utils'
import FinishedDetailView from './FinishedDetailView.vue'

const state=vi.hoisted(()=>({api:vi.fn()}))
vi.mock('../../api/http',()=>({api:state.api,idempotencyKey:()=> 'draft-navigation',errorMessage:(e:Error)=>e.message}))
vi.mock('../../stores/auth',()=>({useAuthStore:()=>({can:()=>false})}))
let wrapper:ReturnType<typeof mount>|undefined
beforeEach(()=>{state.api.mockReset();vi.spyOn(window,'confirm').mockReturnValue(false)})
afterEach(()=>{wrapper?.unmount();wrapper=undefined;vi.restoreAllMocks()})

// Partial, unsubmitted drafts: these reasons describe the user's pending work.
// No valid business document, number, measurement, signature or DEV record is created.
const scenarios=[
 {resource:'shipments',title:'新增成品发货出库',reason:'按药房领用安排准备发货，待核对接收信息。'},
 {resource:'inbound',title:'新增成品入库申请',reason:'整理本批生产完成后的入库申请资料。'},
 {resource:'requests',title:'新增成品请验单',reason:'按成品检验安排整理请验资料。'}
]
async function open(resource:string){
 const path='/finished/'+resource
 const router=createRouter({history:createMemoryHistory(),routes:[
  {path,component:{template:'<p>单据列表</p>'}},
  {path:path+'/create',component:FinishedDetailView,meta:{resource,mode:'create'}}
 ]})
 await router.push(path+'/create');await router.isReady()
 wrapper=mount(defineComponent({components:{RouterView},template:'<RouterView/>'}),{global:{plugins:[router],stubs:{
  ACard:{props:['title'],template:'<section><h2 v-if="title">{{title}}</h2><slot/></section>'},
  AButton:{props:['htmlType','disabled'],template:'<button :type="htmlType || \'button\'" :disabled="disabled"><slot/></button>'},
  IncomingReferencePicker:true,FinishedReferencePicker:true,ReadReference:true,TableOverflowHint:true,
  AModal:true,AInputPassword:true,AAlert:true,ASpace:true,ATag:true,ATable:true
 }}})
 await flushPromises()
 return {router,path,cancel:()=>wrapper!.findAll('button').find(button=>button.text()==='取消')!}
}

for(const scenario of scenarios){
 describe(scenario.title,()=>{
  it('keeps entered work and the current route when discard is declined',async()=>{
   const {router,path,cancel}=await open(scenario.resource)
   await wrapper!.get('textarea[aria-label="操作原因"]').setValue(scenario.reason)
   await cancel().trigger('click');await flushPromises()
   expect(window.confirm).toHaveBeenCalledOnce()
   expect(router.currentRoute.value.path).toBe(path+'/create')
   expect((wrapper!.get('textarea').element as HTMLTextAreaElement).value).toBe(scenario.reason)
   expect(state.api).not.toHaveBeenCalled()
  })
  it('leaves only after discard is explicitly accepted',async()=>{
   const {router,path,cancel}=await open(scenario.resource)
   await wrapper!.get('textarea').setValue(scenario.reason)
   vi.mocked(window.confirm).mockReturnValue(true)
   await cancel().trigger('click');await flushPromises()
   expect(window.confirm).toHaveBeenCalledOnce()
   expect(router.currentRoute.value.path).toBe(path)
   expect(wrapper!.text()).toBe('单据列表')
   expect(state.api).not.toHaveBeenCalled()
  })
  it('leaves a blank form without an unnecessary discard prompt',async()=>{
   const {router,path,cancel}=await open(scenario.resource)
   await cancel().trigger('click');await flushPromises()
   expect(window.confirm).not.toHaveBeenCalled()
   expect(router.currentRoute.value.path).toBe(path)
  })
 })
}

it('retains entered work when ordinary route navigation is declined',async()=>{
 const {router,path}=await open('shipments')
 await wrapper!.get('textarea').setValue(scenarios[0]!.reason)
 await router.push(path);await flushPromises()
 expect(router.currentRoute.value.path).toBe(path+'/create')
 expect((wrapper!.get('textarea').element as HTMLTextAreaElement).value).toBe(scenarios[0]!.reason)
})

for(const scenario of scenarios){
 describe(scenario.title+'同组件导航',()=>{
  it('keeps the draft when a change of business source is declined',async()=>{
   const {router,path}=await open(scenario.resource)
   await wrapper!.get('textarea').setValue(scenario.reason)
   const field=scenario.resource==='requests'?'inboundRequestId':'mainBatchId'
   await router.push({path:path+'/create',query:{[field]:'655'}});await flushPromises()
   expect(window.confirm).toHaveBeenCalledOnce()
   expect(router.currentRoute.value.query[field]).toBeUndefined()
   expect((wrapper!.get('textarea').element as HTMLTextAreaElement).value).toBe(scenario.reason)
   expect(state.api).not.toHaveBeenCalled()
  })
  it('changes source and resets the draft only after explicit confirmation',async()=>{
   const {router,path}=await open(scenario.resource)
   await wrapper!.get('textarea').setValue(scenario.reason)
   vi.mocked(window.confirm).mockReturnValue(true)
   const field=scenario.resource==='requests'?'inboundRequestId':'mainBatchId'
   await router.push({path:path+'/create',query:{[field]:'655'}});await flushPromises()
   expect(window.confirm).toHaveBeenCalledOnce()
   expect(router.currentRoute.value.query[field]).toBe('655')
   expect((wrapper!.get('textarea').element as HTMLTextAreaElement).value).toBe('')
   expect(state.api).not.toHaveBeenCalled()
  })
  it('preserves the draft across anchor and non-source query changes',async()=>{
   const {router,path}=await open(scenario.resource)
   await wrapper!.get('textarea').setValue(scenario.reason)
   await router.push({path:path+'/create',hash:'#finished-command'});await flushPromises()
   expect((wrapper!.get('textarea').element as HTMLTextAreaElement).value).toBe(scenario.reason)
   await router.push({path:path+'/create',query:{receivingOnly:'true'}});await flushPromises()
   expect((wrapper!.get('textarea').element as HTMLTextAreaElement).value).toBe(scenario.reason)
   expect(window.confirm).not.toHaveBeenCalled()
  })
 })
}
