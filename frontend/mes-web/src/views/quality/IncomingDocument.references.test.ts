import {render,screen,waitFor,fireEvent,cleanup} from '@testing-library/vue'
import {afterEach,beforeEach,describe,it,expect,vi} from 'vitest'
import scenario from './incomingReferenceScenario.json'
const state=vi.hoisted(()=>({can:vi.fn(),api:vi.fn()}))
vi.mock('../../api/http',()=>({api:state.api,http:{},errorMessage:()=> '关联来源读取失败'}))
vi.mock('../../stores/auth',()=>({useAuthStore:()=>({can:state.can})}))
vi.mock('vue-router',()=>({useRouter:()=>({push:vi.fn()})}))
import IncomingDocument from './IncomingDocument.vue'
const sources:Record<string,unknown>={
 '/quality/samples/1638':scenario.sample,'/quality/sampling-tasks/880':scenario.sampling,
 '/units/6':scenario.unit,'/users/11567':scenario.analyst
}
function mount(){return render(IncomingDocument,{props:{resource:'inspection-tasks',record:structuredClone(scenario.record)},global:{stubs:{
 InspectionRecordOverview:{props:['references'],template:'<output data-testid="references">{{JSON.stringify(references)}}</output>'},
 IncomingFacts:true,InspectionReportOverview:true,InspectionPrintPanel:true,MaterialReleaseOverview:true,IncomingBusinessOverview:true,
 AAlert:{props:['message'],template:'<div>{{message}}<slot name="description"/></div>'},
 AButton:{template:'<button><slot/></button>'},ACard:{template:'<section><slot/></section>'},ASpace:{template:'<div><slot/></div>'},AModal:true
}}})}
beforeEach(()=>{state.can.mockReset().mockReturnValue(true);state.api.mockReset().mockImplementation(async({url}:{url:string})=>{if(!(url in sources))throw Error(url);return structuredClone(sources[url])})})
afterEach(cleanup)
describe('inspection source loading and recovery',()=>{
 it('loads bounded lineage, numeric analyst and shared units once',async()=>{
  mount();expect(screen.getByText(/正在读取关联来源/)).toBeTruthy()
  await waitFor(()=>expect(screen.getByTestId('references').textContent).toContain('plannedUnitId:6'))
  expect(screen.getByTestId('references').textContent).toContain('周敏（QC检验）')
  expect(state.api.mock.calls.filter(([request])=>request.url==='/units/6')).toHaveLength(1)
  expect(screen.queryByText(/正在读取关联来源/)).toBeNull()
 })
 it('does not fetch a reference without its existing permission',async()=>{
  state.can.mockImplementation((permission:string)=>permission!=='qms:sampling:view')
  mount();await waitFor(()=>expect(screen.getByText(/无关联读取权限/)).toBeTruthy())
  expect(state.api.mock.calls.some(([request])=>request.url==='/quality/sampling-tasks/880')).toBe(false)
  expect(screen.getByTestId('references').textContent).not.toContain('samplingTaskId:880')
 })
 it('retries a failed source without changing the input record',async()=>{
  const initial=JSON.stringify(scenario.record)
  state.api.mockImplementation(async({url}:{url:string})=>{if(url==='/quality/sampling-tasks/880')throw Error('unavailable');return structuredClone(sources[url])})
  mount();await waitFor(()=>expect(screen.getByText('重试关联信息')).toBeTruthy())
  state.api.mockImplementation(async({url}:{url:string})=>structuredClone(sources[url]))
  await fireEvent.click(screen.getByText('重试关联信息'))
  await waitFor(()=>expect(screen.getByTestId('references').textContent).toContain('samplingTaskId:880'))
  expect(screen.queryByText('重试关联信息')).toBeNull()
  expect(JSON.stringify(scenario.record)).toBe(initial)
 })
})
