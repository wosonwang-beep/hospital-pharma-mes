<script setup lang="ts">
import {ref,computed,watch} from 'vue'
import {useRoute,useRouter,onBeforeRouteLeave} from 'vue-router'
import {PlusOutlined} from '@ant-design/icons-vue'
import {api} from '../../api/http'
import {useControlledRequest} from '../../api/controlled'
import {useAuthStore} from '../../stores/auth'
import IncomingReferencePicker from '../quality/IncomingReferencePicker.vue'
import ReadReference from '../master/ReadReference.vue'
import MaterialRequestPicker from './MaterialRequestPicker.vue'
import ProcessLookup from '../process/ProcessLookup.vue'
import {frozenPrescriptionItems} from '../production/frozenPrescription'

interface Item{materialRequestItemId?:string;materialName?:string;id?:string;materialLotId:string;formulaItemId:string;issuedQty:string;unitId:string}
interface Issue{materialRequestId?:string;materialRequestNo?:string;batchNo?:string;productName?:string;id:string;mainBatchId:string;issueNo:string;status:string;versionNo:number;issuedAt?:string;items:Item[];returns:Array<{id:string;issueItemId:string;quantity:string;unitId:string;reason:string;returnedBy:string;returnedAt:string}>}

const route=useRoute(),router=useRouter(),auth=useAuthStore(),request=useControlledRequest(),{error,conflict,busy}=request,record=ref<Issue|null>(null),mainBatchId=ref(''),issueNo=ref(''),items=ref<Item[]>([]),reason=ref(''),returnOpen=ref(false),returnItemId=ref(''),returnQuantity=ref(''),returnUnitId=ref(''),baseline=ref(''),materialRequestId=ref(''),linkedRequest=ref<Record<string,any>|null>(null)
const requestPending=ref(false)
const batchContext=ref<Record<string,any>>({}),formulaItems=computed(()=>frozenPrescriptionItems(batchContext.value))
const productSpec=computed(()=>String(batchContext.value?.productSpecification??batchContext.value?.processSnapshot?.snapshot?.product?.specification??batchContext.value?.processSnapshot?.snapshot?.product?.spec??'—')||'—')
const productionLotNo=computed(()=>String(record.value?.batchNo??linkedRequest.value?.batchNo??batchContext.value?.batchNo??'—')||'—')
let batchTicket=0
watch(mainBatchId,async id=>{const ticket=++batchTicket;batchContext.value={};if(!id||!auth.can('production:batch:view'))return;try{const row=await api<Record<string,unknown>>({url:`/main-batches/${id}`});if(ticket===batchTicket)batchContext.value=row}catch{/* Preserve the bound reference if upstream read is unavailable. */}})
const create=computed(()=>route.meta.mode==='create'),edit=computed(()=>create.value||route.meta.mode==='edit'),editable=computed(()=>edit.value&&(!record.value||record.value.status==='DRAFT')&&!busy.value&&!conflict.value)
function formatQty(value:unknown){const n=Number(value);return Number.isFinite(n)?new Intl.NumberFormat('zh-CN',{maximumFractionDigits:6}).format(n):String(value??'—')}
const blank=():Item=>({materialLotId:'',formulaItemId:'',issuedQty:'',unitId:''})
const isFilled=(item:Item)=>Boolean(item.id||item.materialLotId||item.formulaItemId||item.issuedQty||item.unitId||item.materialRequestItemId)
const visibleItems=computed(()=>items.value.map((item,index)=>({item,index})).filter(({item})=>isFilled(item)))
function formulaName(item:Item){
  if(item.materialName)return item.materialName
  const hit=formulaItems.value.find(f=>String(f.formulaItemId)===String(item.formulaItemId))
  return hit?.materialName?String(hit.materialName):item.formulaItemId?`处方明细 #${item.formulaItemId}`:'—'
}
function state(){return JSON.stringify({materialRequestId:materialRequestId.value,mainBatchId:mainBatchId.value,issueNo:issueNo.value,items:items.value})}

const lineModalOpen=ref(false),editingIndex=ref(-1),lineModalErrors=ref<string[]>([]),removeIndex=ref<number|null>(null)
const lineDraft=ref<Item>(blank())
function openAddLine(){
  if(!editable.value)return
  editingIndex.value=-1;lineModalErrors.value=[]
  if(materialRequestId.value){
    const line=linkedRequest.value?.items.find((i:Record<string,any>)=>!/^0(?:\.0+)?$/.test(String(i.remainingQty)))
    lineDraft.value=line?{materialRequestItemId:line.id,materialName:line.materialName,materialLotId:'',formulaItemId:line.formulaItemId,issuedQty:'',unitId:line.unitId}:blank()
  }else{
    lineDraft.value=blank()
  }
  lineModalOpen.value=true
}
function openEditLine(index:number){
  if(!editable.value)return
  const target=items.value[index];if(!target)return
  editingIndex.value=index;lineModalErrors.value=[];lineDraft.value={...target};lineModalOpen.value=true
}
function selectRequestLine(item:Item){
  const line=linkedRequest.value?.items.find((i:Record<string,any>)=>i.id===item.materialRequestItemId)
  if(line){item.formulaItemId=line.formulaItemId;item.materialName=line.materialName;item.unitId=line.unitId;item.materialLotId='';item.issuedQty=''}
}
function confirmLineModal(){
  const d=lineDraft.value,errs:string[]=[]
  if(!d.formulaItemId)errs.push('请选择处方明细')
  if(!d.materialLotId)errs.push('请选择物料批次')
  if(!/^\d{1,12}(\.\d{1,6})?$/.test(String(d.issuedQty??''))||Number(d.issuedQty)<=0)errs.push('出库数量必须大于 0，最多 6 位小数')
  if(!d.unitId)errs.push('请选择出库单位')
  lineModalErrors.value=errs
  if(errs.length)return
  const hit=formulaItems.value.find(f=>String(f.formulaItemId)===String(d.formulaItemId))
  const committed:Item={...d,materialName:d.materialName||(hit?.materialName?String(hit.materialName):undefined)}
  if(editingIndex.value<0){
    const emptyIdx=items.value.findIndex(r=>!isFilled(r))
    if(emptyIdx>=0)items.value[emptyIdx]=committed
    else items.value.push(committed)
  }else{
    items.value[editingIndex.value]=committed
  }
  lineModalOpen.value=false
}
function splitAllocation(index:number){
  const item=items.value[index]
  if(!item)return
  items.value.splice(index+1,0,{...item,id:undefined,materialLotId:'',issuedQty:''})
  openEditLine(index+1)
}
function confirmRemoveLine(){
  if(removeIndex.value===null)return
  const row=items.value[removeIndex.value]
  if(row&&!row.id)items.value.splice(removeIndex.value,1)
  if(!items.value.length)items.value=[blank()]
  removeIndex.value=null
}

async function load(){request.clear();requestPending.value=false;busy.value=true;try{if(create.value){record.value=null;materialRequestId.value=String(route.query.materialRequestId??'');items.value=[blank()]}else{record.value=await api<Issue>({url:`/material-issues/${route.params.id}`});materialRequestId.value=record.value.materialRequestId??'';mainBatchId.value=record.value.mainBatchId;issueNo.value=record.value.issueNo;items.value=record.value.items.map(i=>({...i}))}if(create.value&&materialRequestId.value)chooseRequest(await api({url:`/material-requests/${materialRequestId.value}`}));baseline.value=state()}catch(e){await request.failure(e)}finally{busy.value=false}}
const reloaded=ref(false)
async function reloadConflict(){if(request.busy.value)return;const path=route.fullPath,draft=JSON.parse(JSON.stringify({materialRequestId:materialRequestId.value,mainBatchId:mainBatchId.value,issueNo:issueNo.value,items:items.value,reason:reason.value,returnOpen:returnOpen.value,returnItemId:returnItemId.value,returnQuantity:returnQuantity.value,returnUnitId:returnUnitId.value}));reloaded.value=false;await load();if(route.fullPath!==path)return;materialRequestId.value=draft.materialRequestId;mainBatchId.value=draft.mainBatchId;issueNo.value=draft.issueNo;items.value=draft.items;reason.value=draft.reason;returnOpen.value=draft.returnOpen;returnItemId.value=draft.returnItemId;returnQuantity.value=draft.returnQuantity;returnUnitId.value=draft.returnUnitId;reloaded.value=!request.error.value;request.conflict.value=true}
function acknowledgeConflict(){if(reloaded.value&&!request.busy.value){request.clear();reloaded.value=false}}
async function save(action=''){
  if(request.busy.value||request.conflict.value||requestPending.value)return
  busy.value=true;error.value=''
  try{
    if(action&&!reason.value.trim())throw Error('请填写操作原因')
    const effectiveReason=reason.value.trim()||(create.value?'新增出库单':'编辑出库单')
    const submittedLines=items.value.filter(isFilled)
    if(!action&&!submittedLines.length)throw Error('请至少添加一条出库明细')
    const r=record.value
    const body=action==='confirm'?{versionNo:r!.versionNo,reason:reason.value}:action==='returns'?{versionNo:r!.versionNo,reason:reason.value,items:[{issueItemId:returnItemId.value,quantity:returnQuantity.value,unitId:returnUnitId.value}]}:{...(materialRequestId.value?{materialRequestId:materialRequestId.value}:{}),mainBatchId:mainBatchId.value,issueNo:issueNo.value,items:submittedLines.map(({materialLotId,formulaItemId,issuedQty,unitId,materialRequestItemId})=>({materialLotId,formulaItemId,issuedQty,unitId,...(materialRequestItemId?{materialRequestItemId}:{})})),reason:effectiveReason,...(r?{versionNo:r.versionNo}:{})}
    const result=await request.mutate<Issue>(r?`/material-issues/${r.id}${action?'/'+action:''}`:'/material-issues',r&&!action?'PUT':'POST',body,r?.versionNo)
    baseline.value=state();returnOpen.value=false;reason.value=''
    await router.replace({path:`/wms/issues/${result.id}`,query:route.query})
    await load()
  }catch(e){await request.failure(e)}finally{busy.value=false}
}
function chooseRequest(r:Record<string,any>){linkedRequest.value=r;materialRequestId.value=r.id;mainBatchId.value=r.mainBatchId;items.value=r.items.filter((i:Record<string,any>)=>!/^0(?:\.0+)?$/.test(String(i.remainingQty))).map((i:Record<string,any>)=>({materialRequestItemId:i.id,materialName:i.materialName,materialLotId:'',formulaItemId:i.formulaItemId,issuedQty:i.remainingQty,unitId:i.unitId}))}
watch(materialRequestId,id=>{if(!id&&create.value){if(linkedRequest.value)mainBatchId.value='';linkedRequest.value=null;items.value=[blank()]}})
watch(returnItemId,id=>{returnUnitId.value=record.value?.items.find(i=>i.id===id)?.unitId??''})
onBeforeRouteLeave(()=>!edit.value||baseline.value===state()||window.confirm('离开将放弃未保存的出库输入，是否继续？'))
watch(()=>route.fullPath,load,{immediate:true})
</script>

<template>
  <main :data-ui-template="edit?'T2':'T3'" class="admin-page master-page">
    <header class="admin-page-header">
      <div>
        <a-button v-if="!edit" type="link" @click="router.push({path:'/wms/issues',query:route.query})">← 返回出库列表</a-button>
        <h1>{{create?'新增出库单':edit?'编辑出库单':'出库单详情'}}</h1>
        <p v-if="record&&!edit">{{record.issueNo}} · {{record.status==='CONFIRMED'?'已确认':record.status==='DRAFT'?'草稿':'已关闭'}}</p>
      </div>
      <a-space>
        <a-button v-if="record?.status==='DRAFT'&&!edit&&auth.can('wms:issue:update')" @click="router.push({path:`/wms/issues/${record.id}/edit`,query:route.query})">编辑</a-button>
        <a-button v-if="record?.status==='CONFIRMED'&&auth.can('wms:issue:return')" @click="returnOpen=true">登记退料</a-button>
      </a-space>
    </header>

    <a-alert v-if="error" type="error" :message="error" show-icon/>
    <a-alert v-if="conflict" type="warning" message="记录已变化，输入已保留。请核对后重新加载。">
      <template #action>
        <a-button :disabled="request.busy.value" @click="reloadConflict">读取最新记录</a-button>
        <a-button :disabled="request.busy.value||!reloaded" @click="acknowledgeConflict">确认已核对当前版本</a-button>
        <span v-if="reloaded">当前版本 {{record?.versionNo}}</span>
      </template>
    </a-alert>

    <a-card title="出库信息" class="form-section">
      <div class="master-form">
        <label><span class="form-field-label">领料申请</span><MaterialRequestPicker v-if="editable&&!record" v-model="materialRequestId" :key="route.fullPath" @selected="chooseRequest" @pending="requestPending=$event"/><span v-else class="master-read-value">{{record?.materialRequestNo||linkedRequest?.requestNo||'历史兼容记录：未关联申请'}}</span></label>
        <label><span class="form-field-label">出库单号</span><input v-if="editable" v-model="issueNo" class="master-native-input" aria-label="出库单号"/><span v-else class="master-read-value">{{issueNo||'—'}}</span></label>
        <label><span class="form-field-label">生产指令</span><ReadReference v-if="!editable||record||materialRequestId" field="mainBatchId" :value="mainBatchId" :name="record?.batchNo||linkedRequest?.batchNo"/><input v-else-if="!auth.can('production:batch:view')" v-model="mainBatchId" aria-label="生产指令" class="master-native-input"/><IncomingReferencePicker v-else v-model="mainBatchId" field="mainBatchId" :context="{}" required/></label>
        <label><span class="form-field-label">生产批号</span><span class="master-read-value">{{productionLotNo}}</span></label>
        <label><span class="form-field-label">产品</span><span class="master-read-value">{{record?.productName||linkedRequest?.productName||batchContext?.productName||'由生产指令确定'}}</span></label>
        <label><span class="form-field-label">产品规格</span><span class="master-read-value">{{productSpec}}</span></label>
      </div>
    </a-card>

    <a-card :title="edit?`出库明细（${visibleItems.length} 项）`:'出库明细'" class="form-section issue-items">
      <template #extra>
        <a-button v-if="editable" type="primary" @click="openAddLine"><PlusOutlined/> {{materialRequestId?'添加申请明细分配':'添加出库明细'}}</a-button>
      </template>
      <div v-if="edit" class="table-scroll">
        <table class="wms-t2-table">
          <thead><tr><th>序号</th><th>处方明细</th><th>物料批次</th><th>出库数量</th><th>单位</th><th>操作</th></tr></thead>
          <tbody>
            <tr v-for="({item,index},rowIdx) in visibleItems" :key="item.id||index">
              <td>{{rowIdx+1}}</td>
              <td><b>{{formulaName(item)}}</b></td>
              <td><ReadReference v-if="item.materialLotId" field="materialLotId" :value="item.materialLotId"/><span v-else class="wms-muted">待选批次</span></td>
              <td class="num">{{item.issuedQty?formatQty(item.issuedQty):'—'}}</td>
              <td><ReadReference v-if="item.unitId" field="unitId" :value="item.unitId"/><span v-else>—</span></td>
              <td class="ops">
                <a-button type="link" :disabled="!editable" @click="openEditLine(index)">编辑</a-button>
                <a-button v-if="create&&editable&&materialRequestId" type="link" @click="splitAllocation(index)">拆分批次</a-button>
                <a-button v-if="!item.id" type="link" danger :disabled="!editable" @click="removeIndex=index">移除</a-button>
                <span v-else class="wms-muted">已保留</span>
              </td>
            </tr>
            <tr v-if="!visibleItems.length"><td colspan="6" class="wms-empty">暂无出库明细，请点击右上角「添加出库明细」在居中弹窗中录入</td></tr>
          </tbody>
        </table>
      </div>
      <div v-else class="table-scroll">
        <table class="wms-t2-table">
          <thead><tr><th>序号</th><th>处方明细</th><th>物料批次</th><th>出库数量</th><th>单位</th></tr></thead>
          <tbody>
            <tr v-for="(item,index) in items" :key="item.id||index">
              <td>{{index+1}}</td>
              <td><b>{{formulaName(item)}}</b></td>
              <td><ReadReference field="materialLotId" :value="item.materialLotId"/></td>
              <td class="num">{{formatQty(item.issuedQty)}}</td>
              <td><ReadReference field="unitId" :value="item.unitId"/></td>
            </tr>
          </tbody>
        </table>
      </div>
    </a-card>

    <a-card v-if="record?.returns?.length" title="退料记录" class="form-section">
      <a-table :data-source="record.returns" row-key="id" :pagination="false" :scroll="{x:800}" :columns="[{title:'明细',dataIndex:'issueItemId'},{title:'退料数量',dataIndex:'quantity'},{title:'单位',key:'unit'},{title:'原因',dataIndex:'reason'},{title:'操作人',key:'returnedBy'},{title:'时间',dataIndex:'returnedAt'}]">
        <template #bodyCell="{column,record:ret}"><ReadReference v-if="column.key==='unit'" field="unitId" :value="ret.unitId"/><ReadReference v-else-if="column.key==='returnedBy'" field="userId" :value="ret.returnedBy"/></template>
      </a-table>
    </a-card>

    <footer v-if="edit" class="t2-form-actions">
      <a-button type="primary" :disabled="!editable||requestPending" :loading="busy" @click="save()">保存出库单</a-button>
      <a-button @click="router.push({path:'/wms/issues',query:route.query})">取消</a-button>
    </footer>

    <a-card v-else-if="returnOpen||(record?.status==='DRAFT'&&auth.can('wms:issue:confirm'))" title="受控操作" class="form-section">
      <div class="master-form">
        <template v-if="returnOpen">
          <label><span class="form-field-label">退料明细</span><select v-model="returnItemId" class="master-native-input" aria-label="退料明细"><option value="">请选择</option><option v-for="item in record?.items" :key="item.id" :value="item.id">{{item.id}} · 物料批 {{item.materialLotId}}</option></select></label>
          <label><span class="form-field-label">退料数量</span><input v-model="returnQuantity" class="master-native-input" aria-label="退料数量"/></label>
          <label><span class="form-field-label">退料单位</span><ProcessLookup v-model="returnUnitId" resource="units" label="退料单位"/></label>
        </template>
        <label class="form-full-row"><span class="form-field-label">操作原因</span><textarea v-model="reason" class="master-native-input" aria-label="操作原因" maxlength="1000"/></label>
      </div>
      <div class="controlled-actions">
        <a-space>
          <a-button v-if="record?.status==='DRAFT'&&auth.can('wms:issue:confirm')" type="primary" :loading="busy" :disabled="conflict" @click="save('confirm')">确认出库</a-button>
          <a-button v-if="returnOpen" type="primary" :loading="busy" :disabled="conflict" @click="save('returns')">提交退料</a-button>
        </a-space>
      </div>
    </a-card>

    <a-modal v-model:open="lineModalOpen" centered :width="620" :mask-closable="false" :title="editingIndex<0?'添加出库明细':'编辑出库明细'">
      <a-alert v-if="lineModalErrors.length" type="error" show-icon style="margin-bottom:12px" :message="`请修正 ${lineModalErrors.length} 项校验错误`" :description="lineModalErrors.join('；')"/>
      <div class="master-form modal-form-single">
        <label>
          <span class="form-field-label">处方明细</span>
          <select v-if="create&&editable&&materialRequestId" v-model="lineDraft.materialRequestItemId" class="master-native-input" aria-label="弹窗申请明细" @change="selectRequestLine(lineDraft)"><option v-for="line in linkedRequest?.items" :key="line.id" :value="line.id">{{line.materialName}} · 剩余 {{line.remainingQty}} {{line.unitName}}</option></select>
          <span v-else-if="lineDraft.id||materialRequestId" class="master-read-value">{{formulaName(lineDraft)}}</span>
          <input v-else-if="!auth.can('production:batch:view')" v-model="lineDraft.formulaItemId" aria-label="弹窗处方明细" class="master-native-input"/>
          <IncomingReferencePicker v-else v-model="lineDraft.formulaItemId" field="formulaItemId" input-label="弹窗处方明细" :context="{formulaItems}" required/>
        </label>
        <label>
          <span class="form-field-label">物料批次</span>
          <input v-if="!auth.can('wms:inventory:view')" v-model="lineDraft.materialLotId" aria-label="弹窗物料批次" class="master-native-input"/>
          <IncomingReferencePicker v-else v-model="lineDraft.materialLotId" field="materialLotId" input-label="弹窗物料批次" :context="{}" required/>
        </label>
        <label><span class="form-field-label">出库数量</span><input v-model="lineDraft.issuedQty" class="master-native-input" aria-label="弹窗出库数量" placeholder="大于 0，最多 6 位小数"/></label>
        <label><span class="form-field-label">出库单位</span><ProcessLookup v-model="lineDraft.unitId" resource="units" label="弹窗出库单位"/></label>
      </div>
      <template #footer>
        <a-button type="primary" @click="confirmLineModal">确定</a-button>
        <a-button @click="lineModalOpen=false">取消</a-button>
      </template>
    </a-modal>

    <a-modal :open="removeIndex!==null" centered :width="420" :mask-closable="false" title="确认移除未保存明细" @cancel="removeIndex=null">
      <p>确定移除该条未保存出库明细吗？已保存受控记录保持不可物理删除。</p>
      <template #footer>
        <a-button type="primary" danger @click="confirmRemoveLine">确认移除</a-button>
        <a-button @click="removeIndex=null">取消</a-button>
      </template>
    </a-modal>
  </main>
</template>

<style scoped>
.wms-t2-table{width:100%;border-collapse:collapse}
.wms-t2-table th,.wms-t2-table td{padding:11px 12px;border-bottom:1px solid #edf2f7;text-align:left;font-size:13px}
.wms-t2-table th{background:#f7faff;color:#465e78;font-weight:600}
.wms-t2-table .num{font-variant-numeric:tabular-nums}
.wms-t2-table .ops{display:flex;gap:8px;align-items:center}
.wms-muted{font-size:12px;color:#64748b}
.wms-empty{text-align:center;color:#64748b;padding:24px!important}
.modal-form-single{grid-template-columns:1fr!important}
.controlled-actions{display:flex;justify-content:flex-end;margin-top:16px}
</style>
