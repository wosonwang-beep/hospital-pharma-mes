import {afterEach,expect,it,vi} from 'vitest'
import {flushPromises,mount} from '@vue/test-utils'
import FinishedDetailView from './FinishedDetailView.vue'
const state=vi.hoisted(()=>({api:vi.fn()}))
vi.mock('vue-router',()=>({useRoute:()=>({meta:{resource:'reports',mode:'view'},params:{id:'98'},query:{},fullPath:'/finished/reports/98'}),useRouter:()=>({push:vi.fn()}),onBeforeRouteLeave:vi.fn(),onBeforeRouteUpdate:vi.fn()}))
vi.mock('../../api/http',()=>({api:state.api,idempotencyKey:()=> 'criteria-render-check',errorMessage:(e:Error)=>e.message}))
vi.mock('../../stores/auth',()=>({useAuthStore:()=>({can:()=>false})}))
let wrapper:any
afterEach(()=>wrapper?.unmount())
it('renders the supplied report’s range, upper-only and text criteria without ambiguous blank endpoints',async()=>{
 // Historical standard text from the user attachment, not new laboratory results.
 const standards=[
  {specificationItemId:'1',itemName:'pH值',resultType:'NUMERIC',lowerLimit:'4.00',upperLimit:'5.50'},
  {specificationItemId:'2',itemName:'需氧菌总数',resultType:'NUMERIC',upperLimit:'100'},
  {specificationItemId:'3',itemName:'装量',resultType:'TEXT',textAcceptanceCriteria:'应符合规定'}
 ]
 state.api.mockResolvedValue({summary:{items:standards.map(standard=>({standard}))}})
 wrapper=mount(FinishedDetailView,{shallow:true,global:{stubs:{
  ACard:{template:'<section><slot/></section>'},TableOverflowHint:{template:'<div><slot/></div>'},
  ATable:{props:['columns','dataSource'],template:'<table><tbody><tr v-for="row in dataSource"><td v-for="column in columns"><slot name="bodyCell" :column="column" :record="row"/></td></tr></tbody></table>'},
  ReadReference:true,IncomingReferencePicker:true,FinishedReferencePicker:true,AModal:true,ASpace:true,AButton:true,ATag:true,AAlert:true
 }}})
 await flushPromises()
 expect(wrapper.text()).toContain('4.00 – 5.50')
 expect(wrapper.text()).toContain('≤ 100')
 expect(wrapper.text()).toContain('应符合规定')
 expect(wrapper.text()).not.toContain('— ～ 100')
})
