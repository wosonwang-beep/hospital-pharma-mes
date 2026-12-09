import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import {flushPromises, mount} from '@vue/test-utils'
import MaterialRequestDetailView from './MaterialRequestDetailView.vue'
import MaterialRequestPicker from './MaterialRequestPicker.vue'
import IssueDetailView from './IssueDetailView.vue'

const state = vi.hoisted(() => ({api:vi.fn()}))
vi.mock('vue-router', () => ({useRoute:()=>({meta:{mode:'create'},params:{},query:{},fullPath:'/wms/create'}),useRouter:()=>({push:vi.fn()}),onBeforeRouteLeave:vi.fn()}))
vi.mock('../../api/http', () => ({api:state.api,errorMessage:(e:Error)=>e.message,idempotencyKey:()=> 'wms-source-transport'}))
vi.mock('../../stores/auth', () => ({useAuthStore:()=>({can:()=>true})}))

const oldBatch = '582', newBatch = '655'
// In-memory transport ownership only. No valid business creation payload or
// regulated facts; route IDs are technical, numbers denote a kg input draft.
const line = {formulaItemId:'101',requestedQty:'2.5',unitId:'2'}
let wrapper:ReturnType<typeof mount>|undefined
function deferred(){let resolve!:(data:unknown)=>void,reject!:(error:Error)=>void;const promise=new Promise((a,b)=>{resolve=a;reject=b});return {promise,resolve,reject}}
beforeEach(()=>{state.api.mockReset();state.api.mockImplementation(async ({url})=>url==='/material-requests'?{items:[]}:{});vi.spyOn(window,'confirm').mockReturnValue(true)})
afterEach(()=>{wrapper?.unmount();wrapper=undefined;vi.restoreAllMocks()})
async function open(vm:any){wrapper=mount(vm,{shallow:true});await flushPromises();return wrapper.vm as any}
function switchBatch(id:string){wrapper!.findComponent({name:'IncomingReferencePicker'}).vm.$emit('update:modelValue',id)}

describe('WMS source ownership',()=>{
 it('clears old prescription, quantity and unit when changing batch',async()=>{
  const vm=await open(MaterialRequestDetailView);switchBatch(oldBatch);await flushPromises();vm.items=[{...line}];
  switchBatch(newBatch);await flushPromises()
  expect(vm.mainBatchId).toBe(newBatch);expect(vm.items).toEqual([{formulaItemId:'',requestedQty:'',unitId:''}])
 })
 it('keeps the old batch and lines when draft discard is cancelled',async()=>{
  const vm=await open(MaterialRequestDetailView);switchBatch(oldBatch);await flushPromises();vm.items=[{...line}];
  vi.mocked(window.confirm).mockReturnValue(false);switchBatch(newBatch);await flushPromises()
  expect(vm.mainBatchId).toBe(oldBatch);expect(vm.items).toEqual([line])
 })
 it('blocks save before the current batch has loaded',async()=>{
  const vm=await open(MaterialRequestDetailView);const d=deferred();state.api.mockReturnValueOnce(d.promise);switchBatch(newBatch);await flushPromises()
  vm.reason='核对喉咽茶合剂齐套备料';await vm.save();expect(state.api.mock.calls.some(([q])=>q.method==='POST')).toBe(false)
  d.resolve({id:newBatch});await flushPromises()
 })
 it('keeps B selected when A returns later, and ignores errors from A',async()=>{
  const vm=await open(MaterialRequestPicker);const a=deferred(),b=deferred(),c=deferred(),d=deferred()
  state.api.mockReturnValueOnce(a.promise).mockReturnValueOnce(b.promise).mockReturnValueOnce(c.promise).mockReturnValueOnce(d.promise)
  const first=vm.choose('674'),latest=vm.choose('675');b.resolve({id:'675'});await latest;a.resolve({id:'674'});await first
  const earlier=vm.choose('676'),newer=vm.choose('675');d.resolve({id:'675'});await newer;c.reject(new Error('上一份领料申请读取失败'));await earlier
  expect(wrapper!.emitted('selected')).toEqual([[{id:'675'}],[{id:'675'}]]);expect(vm.error).toBe('')
 })
 it('does not restore a pending selection after clear',async()=>{
  const vm=await open(MaterialRequestPicker);const a=deferred();state.api.mockReturnValueOnce(a.promise)
  const first=vm.choose('674');await vm.choose('');a.resolve({id:'674'});await first
  expect(wrapper!.emitted('update:modelValue')).toEqual([['']]);expect(wrapper!.emitted('selected')).toBeUndefined()
 })
 it('clears the batch and issue lines tied to the cleared request',async()=>{
  const vm=await open(IssueDetailView);vm.chooseRequest({id:'674',mainBatchId:oldBatch,items:[]});await flushPromises()
  vm.materialRequestId='';await flushPromises()
  expect(vm.mainBatchId).toBe('');expect(vm.linkedRequest).toBeNull()
 })
})

