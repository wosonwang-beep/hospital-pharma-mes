<script setup lang="ts">
import {ref,computed,watch,onBeforeUnmount} from 'vue'
import {useRoute,useRouter,onBeforeRouteLeave} from 'vue-router'
import {PlusOutlined} from '@ant-design/icons-vue'
import {api} from '../../api/http'
import {useControlledRequest} from '../../api/controlled'
import {useAuthStore} from '../../stores/auth'
import IncomingReferencePicker from '../quality/IncomingReferencePicker.vue'
import ReadReference from '../master/ReadReference.vue'
import ProcessLookup from '../process/ProcessLookup.vue'
import {statusLabels} from './model'
import {frozenPrescriptionItems} from '../production/frozenPrescription'

const route=useRoute(),router=useRouter(),auth=useAuthStore(),control=useControlledRequest(),record=ref<Record<string,any>|null>(null),batch=ref<Record<string,any>>({}),mainBatchId=ref(''),requestNo=ref(''),items=ref<Record<string,any>[]>([]),reason=ref(''),baseline=ref('')
const create=computed(()=>route.meta.mode==='create'),edit=computed(()=>create.value||route.meta.mode==='edit'),editable=computed(()=>edit.value&&(!record.value||record.value.status==='DRAFT')&&!control.busy.value&&!control.conflict.value)
const formulas=computed(()=>frozenPrescriptionItems(batch.value))
const productSpec=computed(()=>String(batch.value?.productSpecification??batch.value?.processSnapshot?.snapshot?.product?.specification??batch.value?.processSnapshot?.snapshot?.product?.spec??'—')||'—')
const productionLotNo=computed(()=>String(record.value?.batchNo??batch.value?.batchNo??'—')||'—')
function formatQty(value:unknown){const n=Number(value);return Number.isFinite(n)?new Intl.NumberFormat('zh-CN',{maximumFractionDigits:6}).format(n):String(value??'—')}
const blank=()=>({formulaItemId:'',requestedQty:'',unitId:''})
const isFilled=(item:Record<string,any>)=>Boolean(item.id||item.formulaItemId||item.requestedQty||item.unitId)
const visibleItems=computed(()=>items.value.map((item,index)=>({item,index})).filter(({item})=>isFilled(item)))

function materialSnapshotFor(item:Record<string,any>){
  const hit=formulas.value.find(f=>String(f.formulaItemId)===String(item.formulaItemId))
  const mid=item.materialId??hit?.materialId
  const mats=Array.isArray(batch.value?.processSnapshot?.snapshot?.materials)?batch.value.processSnapshot.snapshot.materials:[]
  return mid?mats.find((m:Record<string,any>)=>String(m.id??m.materialId)===String(mid)):undefined
}
function formulaSpec(item:Record<string,any>){
  const mat=materialSnapshotFor(item)
  return String(mat?.specification??mat?.packSpec??'—')||'—'
}
function formulaName(item:Record<string,any>){
  if(item.materialName)return String(item.materialName)
  const hit=formulas.value.find(f=>String(f.formulaItemId)===String(item.formulaItemId))
  return hit?.materialName?String(hit.materialName):item.formulaItemId?`物料 #${item.formulaItemId}`:'—'
}
function formulaCode(item:Record<string,any>){
  if(item.materialCode)return String(item.materialCode)
  const mat=materialSnapshotFor(item)
  return mat?.materialCode?String(mat.materialCode):'—'
}
function plannedQtyFor(item:Record<string,any>){
  if(item.plannedQty)return String(item.plannedQty)
  const hit=formulas.value.find(f=>String(f.formulaItemId)===String(item.formulaItemId))
  return hit?.requiredQty?String(hit.requiredQty):''
}
function populateFromPrescription(){
  if(!formulas.value.length)return
  items.value=formulas.value.map(f=>{
    const mats=Array.isArray(batch.value?.processSnapshot?.snapshot?.materials)?batch.value.processSnapshot.snapshot.materials:[]
    const mat=mats.find((m:Record<string,any>)=>String(m.id??m.materialId)===String(f.materialId))
    return {
      formulaItemId:String(f.formulaItemId??''),
      materialId:String(f.materialId??''),
      materialCode:String(mat?.materialCode??''),
      materialName:String(f.materialName??mat?.materialName??''),
      plannedQty:String(f.requiredQty??''),
      requestedQty:String(f.requiredQty??''),
      unitId:String(f.unitId??mat?.baseUnitId??''),
    }
  })
}

function state(){return JSON.stringify({mainBatchId:mainBatchId.value,requestNo:requestNo.value,items:items.value})}
let batchTicket=0
const loadedBatchId=ref('')
const batchReady=computed(()=>!!mainBatchId.value&&loadedBatchId.value===String(mainBatchId.value))
function selectBatch(value:unknown){
  const id=String(value??'')
  if(!create.value||!editable.value||id===String(mainBatchId.value))return
  if(items.value.some(i=>i.formulaItemId||i.requestedQty||i.unitId)&&!window.confirm('切换生产指令将清空当前领料明细，是否继续？'))return
  control.clear();items.value=[blank()];mainBatchId.value=id
}
watch(mainBatchId,async value=>{
  const id=String(value??''),t=++batchTicket;batch.value={};loadedBatchId.value=''
  if(!id)return
  const current=()=>t===batchTicket&&id===String(mainBatchId.value)
  try{
    const b=await api<Record<string,any>>({url:`/main-batches/${id}`})
    if(current()){
      batch.value=b;loadedBatchId.value=id
      if(create.value&&formulas.value.length&&!items.value.some(isFilled))populateFromPrescription()
    }
  }catch(e){if(current()&&create.value)await control.failure(e)}
})
onBeforeUnmount(()=>{batchTicket++})

const lineModalOpen=ref(false),editingIndex=ref(-1),lineModalErrors=ref<string[]>([]),removeIndex=ref<number|null>(null)
const lineDraft=ref<Record<string,any>>(blank())
function openAddLine(){
  if(!editable.value)return
  editingIndex.value=-1;lineModalErrors.value=[];lineDraft.value=blank();lineModalOpen.value=true
}
function openEditLine(index:number){
  if(!editable.value)return
  const target=items.value[index];if(!target)return
  editingIndex.value=index;lineModalErrors.value=[];lineDraft.value={...target};lineModalOpen.value=true
}
function onDraftFormulaPicked(formulaId:string){
  lineDraft.value.formulaItemId=formulaId
  const hit=formulas.value.find(f=>String(f.formulaItemId)===String(formulaId))
  if(hit){
    lineDraft.value.materialId=String(hit.materialId??'')
    lineDraft.value.materialName=String(hit.materialName??'')
    lineDraft.value.plannedQty=String(hit.requiredQty??'')
    if(!lineDraft.value.requestedQty&&hit.requiredQty)lineDraft.value.requestedQty=String(hit.requiredQty)
    if(!lineDraft.value.unitId&&hit.unitId)lineDraft.value.unitId=String(hit.unitId)
  }
}
function confirmLineModal(){
  const d=lineDraft.value,errs:string[]=[]
  if(!d.formulaItemId)errs.push('请选择物料名称')
  if(items.value.some((r,idx)=>idx!==editingIndex.value&&isFilled(r)&&String(r.formulaItemId)===String(d.formulaItemId)))errs.push('同一物料不能重复添加')
  if(!/^\d{1,12}(\.\d{1,6})?$/.test(String(d.requestedQty??''))||Number(d.requestedQty)<=0)errs.push('本次申请量必须大于 0，最多 6 位小数')
  if(!d.unitId)errs.push('请选择申请单位')
  lineModalErrors.value=errs
  if(errs.length)return
  const hit=formulas.value.find(f=>String(f.formulaItemId)===String(d.formulaItemId))
  const committed={...d,materialId:d.materialId||hit?.materialId||'',materialName:d.materialName||hit?.materialName||'',materialCode:d.materialCode||formulaCode(d)}
  if(editingIndex.value<0){
    const emptyIdx=items.value.findIndex(r=>!isFilled(r))
    if(emptyIdx>=0)items.value[emptyIdx]=committed
    else items.value.push(committed)
  }else{
    items.value[editingIndex.value]=committed
  }
  lineModalOpen.value=false
}
function confirmRemoveLine(){
  if(removeIndex.value===null)return
  const row=items.value[removeIndex.value]
  if(row&&!row.id)items.value.splice(removeIndex.value,1)
  if(!items.value.length)items.value=[blank()]
  removeIndex.value=null
}

async function load(){control.clear();control.busy.value=true;try{reason.value='';if(create.value){record.value=null;mainBatchId.value='';requestNo.value='';items.value=[blank()]}else{record.value=await api({url:`/material-requests/${route.params.id}`});mainBatchId.value=record.value!.mainBatchId;requestNo.value=record.value!.requestNo;items.value=record.value!.items.map((i:Record<string,any>)=>({...i}))}baseline.value=state()}catch(e){await control.failure(e)}finally{control.busy.value=false}}
const reloaded=ref(false)
async function reloadConflict(){if(control.busy.value)return;const path=route.fullPath,draft=JSON.parse(JSON.stringify({mainBatchId:mainBatchId.value,requestNo:requestNo.value,items:items.value,reason:reason.value}));reloaded.value=false;await load();if(route.fullPath!==path)return;mainBatchId.value=draft.mainBatchId;requestNo.value=draft.requestNo;items.value=draft.items;reason.value=draft.reason;reloaded.value=!control.error.value;control.conflict.value=true}
function acknowledgeConflict(){if(reloaded.value&&!control.busy.value){control.clear();reloaded.value=false}}
async function save(action='',submitAfterSave=false){
  if(control.busy.value||control.conflict.value||(create.value&&!batchReady.value))return
  control.busy.value=true;control.error.value=''
  try{
    if(action&&!reason.value.trim())throw Error('请填写操作原因')
    const effectiveReason=reason.value.trim()||(create.value?'新增领料申请':'编辑领料申请')
    const submittedLines=items.value.filter(isFilled)
    if(!action&&!submittedLines.length)throw Error('请至少添加一条申请物料')
    const r=record.value
    const body=action
      ?{versionNo:r!.versionNo,reason:reason.value}
      :{...(requestNo.value.trim()?{requestNo:requestNo.value.trim()}:{}),reason:effectiveReason,items:submittedLines.map(i=>({...(!create.value&&i.id?{id:i.id}:{}),formulaItemId:i.formulaItemId,requestedQty:i.requestedQty,unitId:i.unitId})),...(r?{versionNo:r.versionNo}:{mainBatchId:mainBatchId.value})}
    const result=await control.mutate<Record<string,any>>(r?`/material-requests/${r.id}${action?'/'+action:''}`:'/material-requests',r&&!action?'PUT':'POST',body,r?.versionNo)
    if(!action&&submitAfterSave&&auth.can('wms:request:submit')){
      await control.mutate<Record<string,any>>(`/material-requests/${result.id}/submit`,'POST',{versionNo:result.versionNo,reason:'提交领料申请'},result.versionNo)
    }
    baseline.value=state()
    await router.replace({path:`/wms/requests/${result.id}`,query:route.query})
    await load()
  }catch(e){await control.failure(e)}finally{control.busy.value=false}
}
onBeforeRouteLeave(()=>!edit.value||baseline.value===state()||window.confirm('离开将放弃未保存的领料申请，是否继续？'))
watch([()=>route.params.id,()=>route.meta.mode],load,{immediate:true})
</script>

<template>
  <main :data-ui-template="edit?'T2':'T3'" class="admin-page master-page">
    <header class="admin-page-header">
      <div>
        <a-button v-if="!edit" type="link" @click="router.push({path:'/wms/requests',query:route.query})">← 返回领料申请</a-button>
        <h1>{{create?'新增领料申请':edit?'编辑领料申请':record?.requestNo||'领料申请详情'}}</h1>
        <p v-if="record&&!edit"><a-tag>{{statusLabels[record.status]}}</a-tag> {{record.batchNo}} · {{record.productName}}</p>
      </div>
      <a-space>
        <a-button v-if="!edit&&record?.allowedActions?.includes('UPDATE')&&auth.can('wms:request:update')" @click="router.push({path:`/wms/requests/${record.id}/edit`,query:route.query})">编辑</a-button>
        <a-button v-if="!edit&&['SUBMITTED','PARTIALLY_ISSUED'].includes(record?.status)&&auth.can('wms:issue:create')" type="primary" @click="router.push({path:'/wms/issues/create',query:{materialRequestId:record!.id}})">按此申请出库</a-button>
      </a-space>
    </header>

    <a-alert v-if="control.error.value" type="error" :message="control.error.value" show-icon/>
    <a-alert v-if="control.conflict.value" type="warning" message="记录已变化，输入已保留；请核对后重新加载。">
      <template #action>
        <a-button :disabled="control.busy.value" @click="reloadConflict">读取最新记录</a-button>
        <a-button :disabled="control.busy.value||!reloaded" @click="acknowledgeConflict">确认已核对当前版本</a-button>
        <span v-if="reloaded">当前版本 {{record?.versionNo}}</span>
      </template>
    </a-alert>

    <a-card title="申请信息" class="form-section">
      <div class="master-form">
        <label><span class="form-field-label">申请单号</span><span v-if="create" class="master-read-value wms-auto-no">提交/保存时按日流水自动生成（YYYYMMDD0001）</span><span v-else class="master-read-value">{{requestNo}}</span></label>
        <label><span class="form-field-label">生产指令</span><IncomingReferencePicker v-if="create" :model-value="mainBatchId" :disabled="!editable" @update:model-value="selectBatch" field="mainBatchId" :context="{}" required input-label="生产指令"/><span v-else class="master-read-value">{{record?.batchNo}}</span></label>
        <label><span class="form-field-label">产品</span><ReadReference v-if="record?.productId||batch.productId" field="productId" :value="record?.productId||batch.productId" :name="record?.productName"/><span v-else class="master-read-value">请先选择生产指令</span></label>
        <label><span class="form-field-label">产品规格</span><span class="master-read-value">{{productSpec}}</span></label>
        <label><span class="form-field-label">生产批号</span><span class="master-read-value">{{productionLotNo}}</span></label>
      </div>
    </a-card>

    <a-card :title="edit?`申请物料（${visibleItems.length} 项）`:'申请物料'" class="form-section">
      <template #extra>
        <a-space v-if="edit">
          <a-button v-if="create&&batchReady&&formulas.length" :disabled="!editable" @click="populateFromPrescription">重置为处方用量</a-button>
          <a-button type="primary" :disabled="!editable||(create&&!batchReady)" @click="openAddLine"><PlusOutlined/> 添加申请物料</a-button>
        </a-space>
      </template>
      <div v-if="edit" class="table-scroll">
        <table class="wms-t2-table">
          <thead><tr><th>序号</th><th>物料编码</th><th>物料名称</th><th>规格</th><th>处方计划量</th><th>本次申请量</th><th>单位</th><th>操作</th></tr></thead>
          <tbody>
            <tr v-for="({item,index},rowIdx) in visibleItems" :key="item.id||index">
              <td>{{rowIdx+1}}</td>
              <td>{{formulaCode(item)}}</td>
              <td><b>{{formulaName(item)}}</b></td>
              <td>{{formulaSpec(item)}}</td>
              <td class="num wms-muted">{{plannedQtyFor(item)?formatQty(plannedQtyFor(item)):'—'}}</td>
              <td class="num"><b>{{formatQty(item.requestedQty)}}</b></td>
              <td><ReadReference field="unitId" :value="item.unitId" :name="item.unitName"/></td>
              <td class="ops">
                <a-button type="link" :disabled="!editable" @click="openEditLine(index)">调整数量</a-button>
                <a-button v-if="!item.id" type="link" danger :disabled="!editable" @click="removeIndex=index">移除</a-button>
                <span v-else class="wms-muted">已保留</span>
              </td>
            </tr>
            <tr v-if="!visibleItems.length"><td colspan="8" class="wms-empty">{{create&&!batchReady?'请先选择生产指令，系统将自动带出冻结处方物料清单':'暂无申请物料，可点击右上角「添加申请物料」录入'}}</td></tr>
          </tbody>
        </table>
      </div>
      <a-table v-else :data-source="items" row-key="id" :pagination="false" :columns="[{title:'物料编码',dataIndex:'materialCode'},{title:'物料名称',dataIndex:'materialName'},{title:'申请数量',dataIndex:'requestedQty'},{title:'已出库量',dataIndex:'issuedQty'},{title:'剩余待发量',dataIndex:'remainingQty'},{title:'单位',dataIndex:'unitName'}]"/>
    </a-card>

    <a-card v-if="record?.linkedIssues?.length" title="关联出库单" class="form-section">
      <a-button v-for="i in record.linkedIssues" :key="i.id" type="link" @click="router.push(`/wms/issues/${i.id}`)">{{i.issueNo}} · {{statusLabels[i.status]}}</a-button>
    </a-card>

    <footer v-if="edit" class="t2-form-actions">
      <a-button v-if="auth.can('wms:request:submit')" type="primary" :disabled="!editable||(create&&!batchReady)" :loading="control.busy.value" @click="save('',true)">提交领料申请</a-button>
      <a-button :type="auth.can('wms:request:submit')?'default':'primary'" :disabled="!editable||(create&&!batchReady)" :loading="control.busy.value" @click="save('',false)">保存草稿</a-button>
      <a-button @click="router.push({path:'/wms/requests',query:route.query})">取消</a-button>
    </footer>

    <a-card v-else-if="record?.allowedActions?.includes('SUBMIT')||record?.allowedActions?.includes('CANCEL')" title="受控操作" class="form-section">
      <div class="master-form"><label class="form-full-row"><span class="form-field-label">操作原因</span><textarea v-model="reason" aria-label="操作原因" class="master-native-input" maxlength="1000"/></label></div>
      <div class="controlled-actions">
        <a-space>
          <a-button v-if="record?.allowedActions?.includes('SUBMIT')&&auth.can('wms:request:submit')" type="primary" :disabled="control.conflict.value" :loading="control.busy.value" @click="save('submit')">提交领料申请</a-button>
          <a-button v-if="record?.allowedActions?.includes('CANCEL')&&auth.can('wms:request:cancel')" :disabled="control.conflict.value" :loading="control.busy.value" @click="save('cancel')">取消申请</a-button>
        </a-space>
      </div>
    </a-card>

    <a-modal v-model:open="lineModalOpen" centered :width="620" :mask-closable="false" :title="editingIndex<0?'添加申请物料':'调整申请物料数量'">
      <a-alert v-if="lineModalErrors.length" type="error" show-icon style="margin-bottom:12px" :message="`请修正 ${lineModalErrors.length} 项校验错误`" :description="lineModalErrors.join('；')"/>
      <div class="master-form modal-form-single">
        <label><span class="form-field-label">物料名称</span><span v-if="lineDraft.id||editingIndex>=0" class="master-read-value">{{formulaName(lineDraft)}}</span><IncomingReferencePicker v-else :model-value="lineDraft.formulaItemId" @update:model-value="onDraftFormulaPicked" field="formulaItemId" :context="{formulaItems:formulas}" input-label="物料名称" required/></label>
        <label><span class="form-field-label">规格</span><span class="master-read-value">{{formulaSpec(lineDraft)}}</span></label>
        <label><span class="form-field-label">处方计划量</span><span class="master-read-value">{{plannedQtyFor(lineDraft)?formatQty(plannedQtyFor(lineDraft)):'—'}}</span></label>
        <label><span class="form-field-label">本次申请量</span><input v-model="lineDraft.requestedQty" aria-label="本次申请量" class="master-native-input" placeholder="大于 0，最多 6 位小数"/></label>
        <label><span class="form-field-label">申请单位</span><ProcessLookup v-model="lineDraft.unitId" resource="units" label="申请单位"/></label>
      </div>
      <template #footer>
        <a-button type="primary" @click="confirmLineModal">确定</a-button>
        <a-button @click="lineModalOpen=false">取消</a-button>
      </template>
    </a-modal>

    <a-modal :open="removeIndex!==null" centered :width="420" :mask-closable="false" title="确认移除未保存明细" @cancel="removeIndex=null">
      <p>确定移除该条申请物料吗？已保存受控记录保持不可物理删除。</p>
      <template #footer>
        <a-button type="primary" danger @click="confirmRemoveLine">确认移除</a-button>
        <a-button @click="removeIndex=null">取消</a-button>
      </template>
    </a-modal>
  </main>
</template>

<style scoped>
.master-form :deep(.process-lookup){width:100%;min-width:0}
.master-form :deep(.process-lookup .ant-select){width:100%}
.wms-auto-no{color:#64748b;font-style:italic}
.wms-t2-table{width:100%;border-collapse:collapse}
.wms-t2-table th,.wms-t2-table td{padding:11px 12px;border-bottom:1px solid #edf2f7;text-align:left;font-size:13px}
.wms-t2-table th{background:#f7faff;color:#465e78;font-weight:600;white-space:nowrap}
.wms-t2-table .num{font-variant-numeric:tabular-nums;white-space:nowrap}
.wms-t2-table .ops{display:flex;gap:8px;align-items:center;white-space:nowrap}
.wms-muted{font-size:12px;color:#64748b}
.wms-empty{text-align:center;color:#64748b;padding:24px!important}
.modal-form-single{grid-template-columns:1fr!important}
.modal-form-single .master-read-value{text-align:left}
.controlled-actions{display:flex;justify-content:flex-end;margin-top:16px}
</style>
