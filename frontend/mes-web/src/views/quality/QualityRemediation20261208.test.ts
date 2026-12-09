import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {cleanup,fireEvent,render,waitFor} from '@testing-library/vue'
import {afterEach,describe,expect,it,vi} from 'vitest'
import Antd from 'ant-design-vue'
import {operations,resources,schemas} from './incomingModel'
import IncomingReferencePicker from './IncomingReferencePicker.vue'
import IncomingFormFields from './IncomingFormFields.vue'
const receiptLiveSource=readFileSync(resolve(__dirname,'../wms/ReceiptLiveView.vue'),'utf-8')

const api=vi.hoisted(()=>vi.fn())
vi.mock('../../api/http',()=>({api,errorMessage:String}))
afterEach(()=>{cleanup();vi.clearAllMocks()})

describe('Quality & Inbound remediation contracts (2026-12-08)',()=>{
 it('requires qms:sample:receive for incoming sample receipt instead of qms:sampling:execute',()=>{
  const op=operations.find(o=>o.path==='/quality/samples/{id}/receive'&&o.method==='POST')
  expect(op?.permission).toBe('qms:sample:receive')
 })

 it('includes sourceLocationId/sourceContainerId in SamplingDetailCommand and exposes plan/update actions',()=>{
  const props=schemas.SamplingDetailCommand?.properties??{}
  expect(props.sourceLocationId).toBeTruthy()
  expect(props.sourceContainerId).toBeTruthy()
  expect(resources['sampling-tasks']?.actions).toContain('plan')
  expect(resources.deviations?.actions).toContain('update')
  expect(operations.some(o=>o.path==='/quality/sampling-tasks/{id}/plan'&&o.method==='POST')).toBe(true)
 })

 it('queries active basic-library /quality/specifications/{id} for production test items instead of retired specification-versions',async()=>{
  api.mockImplementation(async(config:any)=>config.url==='/samples/410'?{id:'410',qcSpecificationVersionId:'82'}:{id:'82',items:[{specificationItemId:'901',itemName:'pH值测定',itemCode:'PH'}]})
  render(IncomingReferencePicker,{
   props:{field:'specificationItemId',modelValue:'',context:{sampleId:'410'}},
   global:{plugins:[Antd],stubs:{transition:false,'transition-group':false}}
  })
  await waitFor(()=>expect(api).toHaveBeenCalledWith(expect.objectContaining({url:'/quality/specifications/82'})))
  expect(api.mock.calls.every(([config])=>!String(config.url).includes('/quality/specification-versions'))).toBe(true)
 })

 it('edits array items in IncomingFormFields via summary table and centered modal without mutating parent on cancel',async()=>{
  const schema={
   type:'object',
   properties:{
    details:{
     type:'array',
     items:{
      type:'object',
      required:['samplingTool'],
      properties:{
       samplingTool:{type:'string',maxLength:100},
       remark:{type:'string',maxLength:200}
      }
     }
    }
   }
  }
  const onUpdate=vi.fn()
  const view=render(IncomingFormFields,{
   props:{schema,modelValue:{details:[]},'onUpdate:modelValue':onUpdate},
   global:{plugins:[Antd],stubs:{transition:false,'transition-group':false}}
  })
  expect(view.container.querySelector('.array-summary-table')).toBeTruthy()
  expect(view.container.querySelector('.array-row')).toBeNull()
  await fireEvent.click(view.getByRole('button',{name:/新增/}))
  await waitFor(()=>expect(document.querySelector('.ant-modal-content')).toBeTruthy())
  const footerBtns=[...document.querySelectorAll('.ant-modal-footer button')].map(b=>b.textContent?.replace(/\s+/g,''))
  expect(footerBtns).toEqual(['确定','取消'])
  await fireEvent.click(document.querySelectorAll('.ant-modal-footer button')[1]!)
  expect(onUpdate).not.toHaveBeenCalled()
 })

 it('uses ordinary T2 title-only header and centered line modal in ReceiptLiveView without inline bpm-lines table',()=>{
  expect(receiptLiveSource).not.toContain('class="bpm-lines"')
  expect(receiptLiveSource).not.toContain('返回收货记录</a-button><h1>')
  expect(receiptLiveSource).toContain('v-model:open="lineModalOpen" centered')
  expect(receiptLiveSource).toContain('<template #footer><a-button type="primary" @click="confirmLineModal">确定</a-button><a-button @click="lineModalOpen=false">取消</a-button></template>')
 })
})
