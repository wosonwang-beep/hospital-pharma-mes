import {beforeEach,afterEach,it,vi,expect} from 'vitest'
import {mount,flushPromises} from '@vue/test-utils'
import {reactive} from 'vue'
import ReadReference from '../master/ReadReference.vue'
import Picker from './IncomingReferencePicker.vue'
import Fields from './IncomingFormFields.vue'
import Detail from './ProductionQualityDetail.vue'
import {clearReferenceCache} from '../master/referenceCache'
import {commandBody,initial,schemas} from './incomingModel'
const s=vi.hoisted(()=>({api:vi.fn(),route:{} as any}))
vi.mock('../../api/http',()=>({api:s.api,errorMessage:()=> '读取失败',idempotencyKey:()=> 'quality-presentation-request'}))
vi.mock('../../stores/auth',()=>({useAuthStore:()=>({can:()=>true,identity:{userId:'11568',organizationId:'1',permissionCodes:[]}})}))
vi.mock('vue-router',()=>({useRoute:()=>s.route,useRouter:()=>({push:vi.fn(),replace:vi.fn()}),onBeforeRouteLeave:vi.fn(),onBeforeRouteUpdate:vi.fn()}))
let w:ReturnType<typeof mount>
beforeEach(()=>{vi.clearAllMocks();clearReferenceCache();s.route=reactive({params:{},query:{},meta:{resource:'production-plans',mode:'create'},fullPath:'/quality/production-plans/create'});s.api.mockImplementation(async({url}:any)=>url==='/products/2'?{id:'2',productName:'喉咽茶合剂',productCode:'HYTEA100'}:url==='/main-batches/582'?{id:'582',batchNo:'HYTEA-20261109-001',productId:'2',plannedQty:'400000',unitId:'3',status:'RELEASED'}:{items:[],total:0})})
afterEach(()=>{w?.unmount();vi.restoreAllMocks()})
it('does not request an empty product reference',async()=>{w=mount(ReadReference,{props:{field:'productId',value:''}});await flushPromises();expect(s.api).not.toHaveBeenCalled();expect(w.text()).toBe('—')})
it('reads the selected product after an initially empty reference',async()=>{w=mount(ReadReference,{props:{field:'productId',value:''}});await flushPromises();await w.setProps({value:'2'});await flushPromises();expect(s.api.mock.calls.map(([r])=>r.url)).toEqual(['/products/2']);expect(w.text()).toBe('喉咽茶合剂')})
it('resolves an already bound instruction outside the current draft page by its real batch number',async()=>{w=mount(Picker,{props:{field:'mainBatchId',modelValue:'582',context:{},queryFilters:{status:'DRAFT',productionSchemaVersion:2}},shallow:true});await flushPromises();const options=(w.vm as any).choices;expect(options[0].label).toContain('HYTEA-20261109-001');expect(options[0].label).toContain('已下达');expect(s.api.mock.calls.find(([r])=>r.url==='/main-batches')?.[0].params.status).toBe('DRAFT')})
it('keeps binding visible when a detail read fails and never invents a business name',async()=>{s.api.mockImplementation(async({url}:any)=>{if(url==='/main-batches/582')throw Error('not readable');return {items:[],total:0}});w=mount(Picker,{props:{field:'mainBatchId',modelValue:'582',context:{}},shallow:true});await flushPromises();expect((w.vm as any).choices[0].label).toContain('582');expect(w.emitted('update:modelValue')).toBeUndefined()})
it('does not display the fixed expression format version but retains its contract value',async()=>{const schema={type:'object',required:['dslVersion'],properties:{dslVersion:{type:'integer',enum:[1]}}};const value=initial(schema) as Record<string,unknown>;w=mount(Fields,{props:{schema,modelValue:value},shallow:true});expect(w.text()).not.toContain('dslVersion');expect(commandBody(schema,value)).toEqual({dslVersion:1})})
it('ordinary quality create page has no header return link',async()=>{w=mount(Detail,{shallow:true});await flushPromises();expect(w.find('header').text()).not.toContain('返回列表');expect(w.find('header h1').text()).toBe('新增生产质量计划')})
