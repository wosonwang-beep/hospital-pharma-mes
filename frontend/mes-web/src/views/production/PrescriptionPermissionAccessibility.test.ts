import {afterEach,beforeEach,expect,it,vi} from 'vitest'
import {reactive} from 'vue'
import {flushPromises,mount} from '@vue/test-utils'
import Antd from 'ant-design-vue'
import Detail from './PrescriptionDetailView.vue'
import evidence from './prescriptionMenuEvidence.json'
// Business fields are observed prescription1/2, verified again2026-12-07.
// Permissions/allowedActions are technical authorization projections only.
// No DEV write, fabricated prescription, qualification, signature or quality evidence.
const s=vi.hoisted(()=>({api:vi.fn(),permissions:[] as string[],route:{} as any,leave:vi.fn(),update:vi.fn(),row:{} as any}))
vi.mock('../../api/http',()=>({api:s.api,errorMessage:(e:Error)=>e.message,idempotencyKey:()=>crypto.randomUUID()}))
vi.mock('../../stores/auth',()=>({useAuthStore:()=>({can:(p:string)=>s.permissions.includes(p)})}))
vi.mock('vue-router',()=>({useRoute:()=>s.route,useRouter:()=>({push:vi.fn(),replace:vi.fn()}),onBeforeRouteLeave:s.leave,onBeforeRouteUpdate:s.update}))
const clone=<T,>(v:T):T=>JSON.parse(JSON.stringify(v))
let w:ReturnType<typeof mount>|undefined
const vm=()=>w!.vm as any
async function open(mode='view',active=false){s.row=clone(active?evidence.active:evidence.draft);s.route=reactive({meta:{mode},params:{id:s.row.id},query:{},path:'/production/prescriptions/'+s.row.id+(mode==='edit'?'/edit':''),fullPath:'/production/prescriptions/'+s.row.id});s.api.mockImplementation(async({url}:any)=>url==='/process-packages'?{items:[clone(evidence.process)],total:1}:clone(s.row));w=mount(Detail,{global:{plugins:[Antd],stubs:{ProcessLookup:true}}});await flushPromises()}
function hasControlCard(){return w!.findAll('.ant-card-head-title').some(c=>c.text()==='受控操作')}
beforeEach(()=>{vi.clearAllMocks();s.permissions=['production:prescription:view'];vi.stubGlobal('ResizeObserver',class{observe(){}unobserve(){}disconnect(){}})})
afterEach(()=>{w?.unmount();w=undefined;vi.restoreAllMocks();vi.unstubAllGlobals()})
it('pure viewer has no unused reason input or controlled-operation card',async()=>{await open();expect(hasControlCard()).toBe(false);expect(w!.find('.prescription-actions').exists()).toBe(false);expect(s.leave.mock.calls[0]?.[0]()).toBe(true)})
it('a readonly active record has no reason field for a user who cannot deactivate',async()=>{await open('view',true);expect(hasControlCard()).toBe(false);expect(w!.findAll('button').some(b=>b.text()==='停用处方')).toBe(false)})
it('update permission alone retains the required edit reason without activate access',async()=>{s.permissions.push('production:prescription:update');await open('edit');expect(hasControlCard()).toBe(true);expect(w!.find('.prescription-actions input').exists()).toBe(true);expect(w!.findAll('button').some(b=>b.text()==='设为在用')).toBe(false);expect(w!.findAll('button').some(b=>b.text()==='保存草稿')).toBe(true)})
it('activate permission alone exposes its existing action while recipe fields remain readonly',async()=>{s.permissions.push('production:prescription:activate');await open();expect(hasControlCard()).toBe(true);expect(w!.findAll('button').some(b=>b.text()==='设为在用')).toBe(true);expect(w!.findAll('tbody input').every(i=>i.attributes('disabled')!==undefined)).toBe(true)})
it('edit URL cannot make a draft editable when the user lacks update permission',async()=>{await open('edit');expect(vm().editable).toBe(false);expect(w!.findAll('button').some(b=>b.text()==='保存草稿')).toBe(false);expect(w!.findAll('button').some(b=>b.text()==='移除')).toBe(false);expect(w!.find('h1').text()).toBe('生产处方详情');expect(w!.findAll('tbody input').every(i=>i.attributes('disabled')!==undefined)).toBe(true)})
it('server forbidden activation is hidden and direct handler cannot bypass it',async()=>{s.permissions.push('production:prescription:activate');await open();s.row.allowedActions=[];await vm().load();s.api.mockClear();vm().reason='核对氯化钾溶液处方状态';await vm().transition('activate');expect(hasControlCard()).toBe(false);expect(s.api).not.toHaveBeenCalled()})
it('server forbidden editing cannot be bypassed through the child controls or save handler',async()=>{s.permissions.push('production:prescription:update');await open('edit');s.row.allowedActions=[];await vm().load();s.api.mockClear();const before=clone(vm().form.items);vm().addItem();vm().removeItem(0);await vm().save();expect(vm().form.items).toEqual(before);expect(vm().editable).toBe(false);expect(s.api).not.toHaveBeenCalled()})
it('new recipe content is disabled when create permission is absent',async()=>{await open('create');expect(vm().editable).toBe(false);expect(w!.find('.prescription-form input').attributes('disabled')).toBeDefined();expect(w!.findAll('button').some(b=>b.text()==='保存草稿')).toBe(false)})
it('each original ingredient quantity, overage, critical flag and remove button has a unique name',async()=>{s.permissions.push('production:prescription:update');await open('edit');for(const item of evidence.draft.items){const row=w!.findAll('tbody tr')[item.lineNo-1]!;expect(row.find(`input[aria-label="物料 ${item.lineNo} 标准用量"]`).exists()).toBe(true);expect(row.find(`input[aria-label="物料 ${item.lineNo} 超量百分比"]`).exists()).toBe(true);expect(row.find(`input[type="checkbox"][aria-label="物料 ${item.lineNo} 关键物料"]`).exists()).toBe(true);expect(row.find(`button[aria-label="移除物料 ${item.lineNo}"]`).exists()).toBe(true)}})
it('server-disabled editing does not incorrectly claim that the current account lacks permission',async()=>{s.permissions.push('production:prescription:update');await open('edit');s.row.allowedActions=[];await vm().load();expect(w!.find('.ant-alert-message').text()).toBe('当前处方暂不允许编辑内容。')})
