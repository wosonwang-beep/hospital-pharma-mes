import {afterEach,beforeEach,expect,it,vi} from 'vitest'
import {mount,flushPromises} from '@vue/test-utils'
import QualityActions from './FunctionalQualityActions.vue'
const s=vi.hoisted(()=>({api:vi.fn(),can:vi.fn()}))
vi.mock('vue-router',()=>({onBeforeRouteLeave:vi.fn(),onBeforeRouteUpdate:vi.fn()}))
vi.mock('../../api/http',()=>({api:s.api,errorMessage:(e:Error)=>e.message,idempotencyKey:()=> 'inventory-decision-recovery'}))
vi.mock('../../stores/auth',()=>({useAuthStore:()=>({can:s.can})}))
// Isolated read projections exercise conflict recovery; no signature request or business write is sent.
const lot={id:'25',lotNo:'PW-20261007',versionNo:3,qualityStatus:'RELEASED',inventoryStatus:'AVAILABLE',expiryDate:'2026-10-14',allowedActions:['FREEZE'],inventoryDecisions:[]}
const reason='复核纯化水有效期后冻结库存'
const passthrough={template:'<section><slot/><slot name="action"/></section>'}
let w:ReturnType<typeof mount>|undefined
const vm=()=>w!.vm as any
async function open(row:any=lot){w=mount(QualityActions,{shallow:true,props:{kind:'lot',row:structuredClone(row)},global:{stubs:{ACard:passthrough,ASpace:passthrough,AAlert:{props:['message'],template:'<div role="alert">{{message}}<slot name="action"/></div>'},AButton:{template:'<button><slot/></button>'},IncomingFacts:true}}});await flushPromises()}
beforeEach(()=>{vi.clearAllMocks();s.can.mockReturnValue(true);s.api.mockRejectedValue(Error('未经安排的接口调用'));vi.spyOn(window,'confirm').mockReturnValue(true)})
afterEach(()=>{w?.unmount();w=undefined;vi.restoreAllMocks()})

it('stock status and role permission cannot create an action omitted by allowedActions',async()=>{
 await open({...lot,allowedActions:[]})
 expect(w!.text()).not.toContain('冻结库存')
 vm().open('freeze')
 expect(vm().action).toBe('')
 expect(s.api).not.toHaveBeenCalled()
})

it('lot conflict reload preserves the reason, clears credentials and requires explicit review',async()=>{
 await open();vm().open('freeze');vm().reason=reason;vm().password='local-credential';vm().conflict=true
 s.api.mockResolvedValue({...lot,versionNo:4})
 await vm().reloadConflict()
 expect(s.api).toHaveBeenCalledWith({url:'/wms/material-lots/25'})
 expect(vm().reason).toBe(reason);expect(vm().password).toBe('')
 expect(vm().data.versionNo).toBe(4);expect(vm().reloaded).toBe(true);expect(vm().conflict).toBe(true)
 vm().acknowledgeConflict();expect(vm().conflict).toBe(false)
 expect(s.api.mock.calls.some(([r])=>r.method==='POST')).toBe(false)
})

it('a failed lot reload cannot acknowledge an unknown current version',async()=>{
 await open();vm().open('freeze');vm().reason=reason;vm().password='local-credential';vm().conflict=true
 s.api.mockRejectedValue(Error('批次读取暂时不可用'))
 await vm().reloadConflict();vm().acknowledgeConflict()
 expect(vm().reason).toBe(reason);expect(vm().password).toBe('')
 expect(vm().data.versionNo).toBe(3);expect(vm().reloaded).toBe(false);expect(vm().conflict).toBe(true)
})

it('cancel and reopen cannot bypass an unresolved lot version conflict',async()=>{
 await open();vm().open('freeze');vm().reason=reason;vm().conflict=true
 vm().cancel();vm().open('freeze')
 expect(vm().conflict).toBe(true);expect(vm().action).toBe('')
 expect(s.api).not.toHaveBeenCalled()
})

it('a newly disallowed action remains blocked after current-version acknowledgement',async()=>{
 await open();vm().open('freeze');vm().reason=reason;vm().conflict=true
 s.api.mockResolvedValue({...lot,versionNo:4,inventoryStatus:'FROZEN',allowedActions:[]})
 await vm().reloadConflict();vm().acknowledgeConflict()
 expect(vm().reason).toBe(reason)
 s.api.mockClear();await vm().save()
 expect(s.api).not.toHaveBeenCalled()
})

it('changing lot identity cannot reuse the previous lot reason or signing credentials',async()=>{
 await open();vm().open('freeze');vm().reason=reason;vm().password='local-credential'
 await w!.setProps({row:{...lot,id:'452',lotNo:'RM-KCL-20261007222422-01',versionNo:1}})
 expect(vm().action).toBe('');expect(vm().reason).toBe('');expect(vm().password).toBe('')
})

it('fresh credentials cannot authorize an action removed by the latest lot response',async()=>{
 await open();vm().open('freeze');vm().reason=reason;vm().conflict=true
 s.api.mockResolvedValue({...lot,versionNo:4,inventoryStatus:'FROZEN',allowedActions:[]})
 await vm().reloadConflict();vm().acknowledgeConflict();vm().password='local-credential'
 s.api.mockClear();await vm().save()
 expect(s.api).not.toHaveBeenCalled()
 expect(vm().reason).toBe(reason)
})
