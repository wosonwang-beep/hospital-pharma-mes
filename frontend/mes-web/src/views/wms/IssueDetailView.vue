<script setup lang="ts">
import {ref,computed,watch,onBeforeUnmount} from 'vue'
import {useRoute,useRouter,onBeforeRouteLeave} from 'vue-router'
import {api,type Page} from '../../api/http'
import {useControlledRequest} from '../../api/controlled'
import {useAuthStore} from '../../stores/auth'
import IncomingReferencePicker from '../quality/IncomingReferencePicker.vue'
import ReadReference from '../master/ReadReference.vue'
import MaterialRequestPicker from './MaterialRequestPicker.vue'
import ProcessLookup from '../process/ProcessLookup.vue'
import {frozenPrescriptionItems} from '../production/frozenPrescription'

interface Item{
  materialRequestItemId?:string
  materialId?:string
  materialName?:string
  requestedQty?:string
  alreadyIssuedQty?:string
  remainingQty?:string
  unitName?:string
  id?:string
  materialLotId:string
  formulaItemId:string
  issuedQty:string
  unitId:string
}
interface EligibleLot{
  lotId:string
  lotNo:string
  expiryDate:string
  locationSummary:string
  availableQty:string
  unitName:string
  reservedForBatch:string
}
interface Issue{materialRequestId?:string;materialRequestNo?:string;batchNo?:string;productName?:string;id:string;mainBatchId:string;issueNo:string;status:string;versionNo:number;issuedAt?:string;items:Item[];returns:Array<{id:string;issueItemId:string;quantity:string;unitId:string;reason:string;returnedBy:string;returnedAt:string}>}

const route=useRoute(),router=useRouter(),auth=useAuthStore(),request=useControlledRequest(),{error,conflict,busy}=request,record=ref<Issue|null>(null),mainBatchId=ref(''),issueNo=ref(''),items=ref<Item[]>([]),reason=ref(''),returnOpen=ref(false),returnItemId=ref(''),returnQuantity=ref(''),returnUnitId=ref(''),baseline=ref(''),materialRequestId=ref(''),linkedRequest=ref<Record<string,any>|null>(null)
const requestPending=ref(false)
const batchContext=ref<Record<string,any>>({}),formulaItems=computed(()=>frozenPrescriptionItems(batchContext.value))
const productSpec=computed(()=>String(batchContext.value?.productSpecification??batchContext.value?.processSnapshot?.snapshot?.product?.specification??batchContext.value?.processSnapshot?.snapshot?.product?.spec??'—')||'—')
const productionLotNo=computed(()=>String(record.value?.batchNo??linkedRequest.value?.batchNo??batchContext.value?.batchNo??'—')||'—')

const reservations=ref<Array<Record<string,any>>>([])
const eligibleLotsByMaterial=ref<Record<string,EligibleLot[]>>({})
let batchTicket=0,lotTicket=0

watch(mainBatchId,async id=>{
  const ticket=++batchTicket
  batchContext.value={};reservations.value=[]
  if(!id)return
  if(auth.can('production:batch:view')){
    try{const row=await api<Record<string,unknown>>({url:`/main-batches/${id}`});if(ticket===batchTicket)batchContext.value=row}catch{/* Preserve bound reference */}
  }
  if(auth.can('wms:reservation:view')){
    try{const rows=await api<Array<Record<string,any>>>({url:`/main-batches/${id}/reservations`});if(ticket===batchTicket)reservations.value=Array.isArray(rows)?rows:[]}catch{/* Optional reservation hint */}
  }
})
onBeforeUnmount(()=>{batchTicket++;lotTicket++})

const create=computed(()=>route.meta.mode==='create'),edit=computed(()=>create.value||route.meta.mode==='edit'),editable=computed(()=>edit.value&&(!record.value||record.value.status==='DRAFT')&&!busy.value&&!conflict.value)
function formatQty(value:unknown){const n=Number(value);return Number.isFinite(n)?new Intl.NumberFormat('zh-CN',{maximumFractionDigits:6}).format(n):String(value??'—')}
const blank=():Item=>({materialLotId:'',formulaItemId:'',issuedQty:'',unitId:''})
const isFilled=(item:Item)=>Boolean(item.id||item.materialLotId||item.formulaItemId||item.issuedQty||item.unitId||item.materialRequestItemId)
const visibleItems=computed(()=>items.value.map((item,index)=>({item,index})).filter(({item})=>isFilled(item)))

function materialIdFor(item:Item){
  if(item.materialId)return String(item.materialId)
  const hit=formulaItems.value.find(f=>String(f.formulaItemId)===String(item.formulaItemId))
  return hit?.materialId?String(hit.materialId):''
}
function formulaSpec(item:Item){
  const mid=materialIdFor(item)
  const mats=Array.isArray(batchContext.value?.processSnapshot?.snapshot?.materials)?batchContext.value.processSnapshot.snapshot.materials:[]
  const mat=mid?mats.find((m:Record<string,any>)=>String(m.id??m.materialId)===mid):undefined
  return String(mat?.specification??mat?.packSpec??'—')||'—'
}
function formulaName(item:Item){
  if(item.materialName)return item.materialName
  const hit=formulaItems.value.find(f=>String(f.formulaItemId)===String(item.formulaItemId))
  return hit?.materialName?String(hit.materialName):item.formulaItemId?`物料 #${item.formulaItemId}`:'—'
}

async function loadEligibleLotsForMaterials(materialIds:string[],batchId:string){
  const ticket=++lotTicket
  const unique=[...new Set(materialIds.filter(Boolean))]
  if(!unique.length||!auth.can('wms:inventory:view'))return
  let resRows=reservations.value
  if(batchId&&!resRows.length&&auth.can('wms:reservation:view')){
    try{resRows=await api<Array<Record<string,any>>>({url:`/main-batches/${batchId}/reservations`});if(ticket===lotTicket)reservations.value=resRows}catch{resRows=[]}
  }
  const map:Record<string,EligibleLot[]>={}
  await Promise.all(unique.map(async mid=>{
    try{
      const [invPage,lotPage]=await Promise.all([
        api<Page<Record<string,any>>>({url:'/wms/inventory',params:{materialId:mid,qualityStatus:'RELEASED',inventoryStatus:'AVAILABLE',page:0,size:100}}),
        api<Page<Record<string,any>>>({url:'/wms/material-lots',params:{materialId:mid,qualityStatus:'RELEASED',inventoryStatus:'AVAILABLE',page:0,size:100}}),
      ])
      const expiryByLot=new Map<string,string>()
      for(const l of lotPage.items??[])expiryByLot.set(String(l.id),String(l.expiryDate??''))
      const options:EligibleLot[]=(invPage.items??[])
        .filter(row=>Number(row.onHandQty)>0)
        .map(row=>{
          const lid=String(row.materialLotId)
          const reserved=resRows
            .filter(r=>String(r.materialLotId)===lid&&r.status==='ACTIVE')
            .reduce((sum,r)=>sum+Number(r.reservedQty||0),0)
          const locs=(row.locationBalances??[]).map((b:Record<string,any>)=>`${b.warehouseName}/${b.locationName}`).join('、')||'—'
          return {
            lotId:lid,
            lotNo:String(row.lotNo??lid),
            expiryDate:expiryByLot.get(lid)||'—',
            locationSummary:locs,
            availableQty:formatQty(row.availableQty),
            unitName:String(row.unitName??''),
            reservedForBatch:reserved>0?formatQty(reserved):'0',
          }
        })
        .sort((a,b)=>{
          const ra=Number(a.reservedForBatch)>0?0:1,rb=Number(b.reservedForBatch)>0?0:1
          if(ra!==rb)return ra-rb
          return (a.expiryDate==='—'?'9999':a.expiryDate).localeCompare(b.expiryDate==='—'?'9999':b.expiryDate)
        })
      map[mid]=options
    }catch{map[mid]=[]}
  }))
  if(ticket===lotTicket)eligibleLotsByMaterial.value={...eligibleLotsByMaterial.value,...map}
}

function lotSummaryFor(item:Item){
  const mid=materialIdFor(item)
  const hit=(eligibleLotsByMaterial.value[mid]??[]).find(l=>l.lotId===String(item.materialLotId))
  if(!hit)return ''
  return `${hit.locationSummary} · 效期 ${hit.expiryDate}${Number(hit.reservedForBatch)>0?` · 本批已预留 ${hit.reservedForBatch}`:''} · 可用 ${hit.availableQty} ${hit.unitName}`
}

function state(){return JSON.stringify({materialRequestId:materialRequestId.value,mainBatchId:mainBatchId.value,issueNo:issueNo.value,items:items.value})}

const lineModalOpen=ref(false),editingIndex=ref(-1),lineModalErrors=ref<string[]>([]),removeIndex=ref<number|null>(null)
const lineDraft=ref<Item>(blank())
const draftEligibleLots=computed(()=>{
  const mid=materialIdFor(lineDraft.value)
  return mid?(eligibleLotsByMaterial.value[mid]??[]):[]
})

function openEditLine(index:number){
  if(!editable.value)return
  const target=items.value[index];if(!target)return
  editingIndex.value=index;lineModalErrors.value=[];lineDraft.value={...target}
  const mid=materialIdFor(target)
  if(mid&&!eligibleLotsByMaterial.value[mid])void loadEligibleLotsForMaterials([mid],mainBatchId.value)
  lineModalOpen.value=true
}
function onDraftLotChange(lotId:string){
  lineDraft.value.materialLotId=lotId
  if(!lineDraft.value.issuedQty&&lineDraft.value.remainingQty)lineDraft.value.issuedQty=lineDraft.value.remainingQty
}
function confirmLineModal(){
  const d=lineDraft.value,errs:string[]=[]
  if(!d.formulaItemId)errs.push('缺少物料信息')
  if(!d.materialLotId)errs.push('请选择已放行可用的物料批次')
  if(!/^\d{1,12}(\.\d{1,6})?$/.test(String(d.issuedQty??''))||Number(d.issuedQty)<=0)errs.push('本次出库量必须大于 0，最多 6 位小数')
  if(d.remainingQty&&Number(d.issuedQty)>Number(d.remainingQty))errs.push(`本次出库量不能超过剩余待发量（${formatQty(d.remainingQty)}）`)
  if(!d.unitId)errs.push('请选择出库单位')
  lineModalErrors.value=errs
  if(errs.length)return
  items.value[editingIndex.value]={...d}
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

async function load(){
  request.clear();requestPending.value=false;busy.value=true
  try{
    if(create.value){
      record.value=null;materialRequestId.value=String(route.query.materialRequestId??'');issueNo.value='';items.value=[blank()]
    }else{
      record.value=await api<Issue>({url:`/material-issues/${route.params.id}`})
      materialRequestId.value=record.value.materialRequestId??''
      mainBatchId.value=record.value.mainBatchId
      issueNo.value=record.value.issueNo
      items.value=record.value.items.map(i=>({...i}))
    }
    if(create.value&&materialRequestId.value)chooseRequest(await api({url:`/material-requests/${materialRequestId.value}`}))
    baseline.value=state()
  }catch(e){await request.failure(e)}finally{busy.value=false}
}
const reloaded=ref(false)
async function reloadConflict(){if(request.busy.value)return;const path=route.fullPath,draft=JSON.parse(JSON.stringify({materialRequestId:materialRequestId.value,mainBatchId:mainBatchId.value,issueNo:issueNo.value,items:items.value,reason:reason.value,returnOpen:returnOpen.value,returnItemId:returnItemId.value,returnQuantity:returnQuantity.value,returnUnitId:returnUnitId.value}));reloaded.value=false;await load();if(route.fullPath!==path)return;materialRequestId.value=draft.materialRequestId;mainBatchId.value=draft.mainBatchId;issueNo.value=draft.issueNo;items.value=draft.items;reason.value=draft.reason;returnOpen.value=draft.returnOpen;returnItemId.value=draft.returnItemId;returnQuantity.value=draft.returnQuantity;returnUnitId.value=draft.returnUnitId;reloaded.value=!request.error.value;request.conflict.value=true}
function acknowledgeConflict(){if(reloaded.value&&!request.busy.value){request.clear();reloaded.value=false}}
async function save(action=''){
  if(request.busy.value||request.conflict.value||requestPending.value)return
  busy.value=true;error.value=''
  try{
    if(action&&!reason.value.trim())throw Error('请填写操作原因')
    if(create.value&&!action&&!materialRequestId.value)throw Error('请先选择已提交的领料申请单')
    const effectiveReason=reason.value.trim()||(create.value?'按领料申请创建出库单':'编辑出库单')
    const allocatedLines=items.value.filter(i=>Boolean(i.materialLotId&&Number(i.issuedQty)>0))
    if(!action&&!allocatedLines.length)throw Error('请至少为一条需求物料完成配批并填写本次出库量')
    const r=record.value
    const body=action==='confirm'
      ?{versionNo:r!.versionNo,reason:reason.value}
      :action==='returns'
        ?{versionNo:r!.versionNo,reason:reason.value,items:[{issueItemId:returnItemId.value,quantity:returnQuantity.value,unitId:returnUnitId.value}]}
        :{...(materialRequestId.value?{materialRequestId:materialRequestId.value}:{}),mainBatchId:mainBatchId.value,...(issueNo.value.trim()?{issueNo:issueNo.value.trim()}:{}),items:allocatedLines.map(({materialLotId,formulaItemId,issuedQty,unitId,materialRequestItemId})=>({materialLotId,formulaItemId,issuedQty,unitId,...(materialRequestItemId?{materialRequestItemId}:{})})),reason:effectiveReason,...(r?{versionNo:r.versionNo}:{})}
    const result=await request.mutate<Issue>(r?`/material-issues/${r.id}${action?'/'+action:''}`:'/material-issues',r&&!action?'PUT':'POST',body,r?.versionNo)
    baseline.value=state();returnOpen.value=false;reason.value=''
    await router.replace({path:`/wms/issues/${result.id}`,query:route.query})
    await load()
  }catch(e){await request.failure(e)}finally{busy.value=false}
}
function chooseRequest(r:Record<string,any>){
  linkedRequest.value=r
  materialRequestId.value=r.id
  mainBatchId.value=r.mainBatchId
  const pending=(r.items??[]).filter((i:Record<string,any>)=>!/^0(?:\.0+)?$/.test(String(i.remainingQty)))
  items.value=pending.map((i:Record<string,any>)=>({
    materialRequestItemId:i.id,
    materialId:String(i.materialId??''),
    materialName:i.materialName,
    requestedQty:String(i.requestedQty??''),
    alreadyIssuedQty:String(i.issuedQty??'0'),
    remainingQty:String(i.remainingQty??''),
    unitName:String(i.unitName??''),
    materialLotId:'',
    formulaItemId:i.formulaItemId,
    issuedQty:'',
    unitId:i.unitId,
  }))
  void loadEligibleLotsForMaterials(pending.map((i:Record<string,any>)=>String(i.materialId??'')),r.mainBatchId)
}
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

    <a-card :title="create?'出库信息（先选领料申请，再逐项配批出库）':'出库信息'" class="form-section">
      <div class="master-form">
        <label><span class="form-field-label">领料申请</span><MaterialRequestPicker v-if="editable&&!record" v-model="materialRequestId" :key="route.fullPath" @selected="chooseRequest" @pending="requestPending=$event"/><span v-else class="master-read-value">{{record?.materialRequestNo||linkedRequest?.requestNo||'历史兼容记录：未关联申请'}}</span></label>
        <label><span class="form-field-label">出库单号</span><span v-if="create" class="master-read-value wms-auto-no">保存时按日流水自动生成（YYYYMMDD0001）</span><span v-else class="master-read-value">{{issueNo||'—'}}</span></label>
        <label><span class="form-field-label">生产指令</span><ReadReference v-if="mainBatchId" field="mainBatchId" :value="mainBatchId" :name="record?.batchNo||linkedRequest?.batchNo"/><span v-else class="master-read-value">请先选择领料申请</span></label>
        <label><span class="form-field-label">生产批号</span><span class="master-read-value">{{productionLotNo}}</span></label>
        <label><span class="form-field-label">产品</span><span class="master-read-value">{{record?.productName||linkedRequest?.productName||batchContext?.productName||'由领料申请带出'}}</span></label>
        <label><span class="form-field-label">产品规格</span><span class="master-read-value">{{productSpec}}</span></label>
      </div>
    </a-card>

    <a-card :title="edit?`出库配批明细（${visibleItems.length} 项）`:'出库明细'" class="form-section issue-items">
      <div v-if="edit" class="table-scroll">
        <table class="wms-t2-table">
          <thead><tr><th>序号</th><th>物料名称 / 规格</th><th>申请量</th><th>已发 / 待发量</th><th>分配物料批次与库位效期</th><th>本次出库量</th><th>单位</th><th>操作</th></tr></thead>
          <tbody>
            <tr v-for="({item,index},rowIdx) in visibleItems" :key="item.id||index">
              <td>{{rowIdx+1}}</td>
              <td><b>{{formulaName(item)}}</b><small class="sub-line">{{formulaSpec(item)}}</small></td>
              <td class="num">{{item.requestedQty?formatQty(item.requestedQty):'—'}}</td>
              <td class="num">{{item.alreadyIssuedQty?formatQty(item.alreadyIssuedQty):'0'}} / <b class="remain-num">{{item.remainingQty?formatQty(item.remainingQty):'—'}}</b></td>
              <td>
                <template v-if="item.materialLotId">
                  <ReadReference field="materialLotId" :value="item.materialLotId"/>
                  <small v-if="lotSummaryFor(item)" class="sub-line">{{lotSummaryFor(item)}}</small>
                </template>
                <a-tag v-else color="orange">待仓管配批</a-tag>
              </td>
              <td class="num"><b>{{item.issuedQty?formatQty(item.issuedQty):'—'}}</b></td>
              <td><ReadReference v-if="item.unitId" field="unitId" :value="item.unitId" :name="item.unitName"/><span v-else>—</span></td>
              <td class="ops">
                <a-button type="link" :disabled="!editable" @click="openEditLine(index)">{{item.materialLotId?'修改配批':'配批出库'}}</a-button>
                <a-button v-if="create&&editable&&materialRequestId" type="link" @click="splitAllocation(index)">拆分批次</a-button>
                <a-button v-if="!item.id&&items.length>1" type="link" danger :disabled="!editable" @click="removeIndex=index">移除</a-button>
              </td>
            </tr>
            <tr v-if="!visibleItems.length"><td colspan="8" class="wms-empty">请先在上方选择一张「已提交 / 部分出库」的领料申请单，系统将自动带出待发物料清单</td></tr>
          </tbody>
        </table>
      </div>
      <div v-else class="table-scroll">
        <table class="wms-t2-table">
          <thead><tr><th>序号</th><th>物料名称</th><th>规格</th><th>物料批次</th><th>出库数量</th><th>单位</th></tr></thead>
          <tbody>
            <tr v-for="(item,index) in items" :key="item.id||index">
              <td>{{index+1}}</td>
              <td><b>{{formulaName(item)}}</b></td>
              <td>{{formulaSpec(item)}}</td>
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
      <a-button type="primary" :disabled="!editable||requestPending||(create&&!materialRequestId)" :loading="busy" @click="save()">保存出库单</a-button>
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

    <a-modal v-model:open="lineModalOpen" centered :width="680" :mask-closable="false" title="配批并填写出库信息">
      <a-alert v-if="lineModalErrors.length" type="error" show-icon style="margin-bottom:12px" :message="`请修正 ${lineModalErrors.length} 项校验错误`" :description="lineModalErrors.join('；')"/>
      <div class="master-form modal-form-single">
        <label><span class="form-field-label">物料名称</span><span class="master-read-value"><b>{{formulaName(lineDraft)}}</b>（规格：{{formulaSpec(lineDraft)}}）</span></label>
        <label v-if="lineDraft.requestedQty"><span class="form-field-label">领料需求</span><span class="master-read-value">申请 {{formatQty(lineDraft.requestedQty)}} · 已发 {{formatQty(lineDraft.alreadyIssuedQty||'0')}} · <b class="remain-num">剩余待发 {{formatQty(lineDraft.remainingQty)}}</b></span></label>
        <label>
          <span class="form-field-label">物料批次</span>
          <a-select v-if="draftEligibleLots.length" :value="lineDraft.materialLotId||undefined" aria-label="物料批次" show-search option-filter-prop="label" placeholder="仅展示本物料已放行可用批次（近效期优先）" @change="onDraftLotChange">
            <a-select-option v-for="l in draftEligibleLots" :key="l.lotId" :value="l.lotId" :label="`${l.lotNo} ${l.locationSummary}`">
              {{l.lotNo}} ｜ 效期 {{l.expiryDate}} ｜ {{l.locationSummary}} ｜ 可用 {{l.availableQty}} {{l.unitName}}{{Number(l.reservedForBatch)>0?` ｜ 本批已预留 ${l.reservedForBatch}`:''}}
            </a-select-option>
          </a-select>
          <IncomingReferencePicker v-else-if="auth.can('wms:inventory:view')" v-model="lineDraft.materialLotId" field="materialLotId" input-label="物料批次" :context="{}" required/>
          <input v-else v-model="lineDraft.materialLotId" aria-label="物料批次" class="master-native-input"/>
        </label>
        <label><span class="form-field-label">本次出库量</span><input v-model="lineDraft.issuedQty" class="master-native-input" aria-label="本次出库量" :placeholder="lineDraft.remainingQty?`不超过剩余待发量 ${formatQty(lineDraft.remainingQty)}`:'大于 0，最多 6 位小数'"/></label>
        <label><span class="form-field-label">出库单位</span><ProcessLookup v-model="lineDraft.unitId" resource="units" label="出库单位"/></label>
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
.wms-auto-no{color:#64748b;font-style:italic}
.wms-t2-table{width:100%;border-collapse:collapse}
.wms-t2-table th,.wms-t2-table td{padding:11px 10px;border-bottom:1px solid #edf2f7;text-align:left;font-size:13px;vertical-align:middle}
.wms-t2-table th{background:#f7faff;color:#465e78;font-weight:600;white-space:nowrap}
.wms-t2-table .num{font-variant-numeric:tabular-nums;white-space:nowrap}
.wms-t2-table .ops{display:flex;gap:8px;align-items:center;white-space:nowrap}
.sub-line{display:block;font-size:12px;color:#64748b;margin-top:2px}
.remain-num{color:#0969da}
.wms-empty{text-align:center;color:#64748b;padding:24px!important}
.modal-form-single{grid-template-columns:1fr!important}
.modal-form-single .master-read-value{text-align:left}
.controlled-actions{display:flex;justify-content:flex-end;margin-top:16px}
</style>
