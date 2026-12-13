<script setup lang="ts">
import {ref,watch,computed,onBeforeUnmount} from 'vue'
import {useRouter,useRoute,onBeforeRouteLeave} from 'vue-router'
import {api,errorMessage,type Page} from '../../api/http'
import {useControlledRequest} from '../../api/controlled'
import ReadReference from '../master/ReadReference.vue'
import {useAuthStore} from '../../stores/auth'
import ProcessLookup from '../process/ProcessLookup.vue'
import {frozenPrescriptionItems} from '../production/frozenPrescription'
import {formatWmsQuantity as formatQty,isPositiveWmsQuantity,compareWmsQuantity,convertWmsQuantity,type WmsConversion} from './wmsQuantity'

const route=useRoute(),router=useRouter(),control=useControlledRequest(),auth=useAuthStore()
const lotFacts=ref<Record<string,any>>({}),options=ref<Record<string,any>[]>([]),issueId=ref(String(route.query.issueId??'')),issue=ref<Record<string,any>|null>(null),history=ref<Record<string,any>[]>([]),itemId=ref(''),quantity=ref(''),unitId=ref(''),reason=ref(''),saved=ref(false),reloaded=ref(false),batchContext=ref<Record<string,any>>({})
let loadTicket=0,searchTicket=0,disposed=false
const recipeId=(row:Record<string,any>)=>String(row.formulaItemId??row.prescriptionItemId??row.recipeItemId??'')
const sourceReady=computed(()=>!!issue.value&&issue.value.status==='CONFIRMED'&&issue.value.allowedActions?.includes('RETURN')&&(!batchContext.value.status||['RELEASED','IN_PROGRESS'].includes(String(batchContext.value.status))))
const selectedItem=computed(()=>issue.value?.items?.find((i:Record<string,any>)=>String(i.id)===String(itemId.value)))
async function allPages(url:string,params:Record<string,unknown>={}){
 const rows:Record<string,any>[]=[];let page=0,total=0
 do{
  const data=await api<Page<Record<string,any>>>({url,params:{...params,page:page++,size:100}})
  const next=data.items??[];rows.push(...next);total=data.total??rows.length
  if(!next.length&&rows.length<total)throw Error('来源明细未完整读取，请重试')
 }while(rows.length<total&&!disposed)
 return rows
}
async function search(keyword=''){
 const ticket=++searchTicket
 if(!auth.can('wms:issue:view'))return
 try{const rows=await allPages('/material-issues',{status:'CONFIRMED',keyword});if(ticket===searchTicket){options.value=rows;if(issue.value&&!rows.some(r=>String(r.id)===String(issue.value!.id)))options.value.push(issue.value)}}
 catch(e){if(ticket===searchTicket)await control.failure(e)}
}
function selectIssue(value:unknown){
 const id=String(value??'')
 if(id===issueId.value||control.busy.value)return
 if((quantity.value||reason.value||itemId.value)&&!window.confirm('切换原出库单将放弃当前退料输入，是否继续？'))return
 reason.value='';saved.value=false;reloaded.value=false;issueId.value=id
}
async function load(preserveDraft=false){
 const ticket=++loadTicket,id=String(issueId.value),previousIssue=issue.value,previousHistory=history.value,previousLots=lotFacts.value,previousBatch=batchContext.value
 control.clear();reloaded.value=false
 if(!preserveDraft){issue.value=null;history.value=[];lotFacts.value={};batchContext.value={};itemId.value='';quantity.value='';unitId.value=''}
 if(!id){control.busy.value=false;return}
 control.busy.value=true
 const current=()=>ticket===loadTicket&&id===String(issueId.value)&&!disposed
 try{
  const fetched=await api<Record<string,any>>({url:'/material-issues/'+id});if(!current())return
  const loadedLots:Record<string,any>={}
  if(auth.can('wms:inventory:view')){
   await Promise.all([...new Set<string>((fetched.items??[]).map((i:Record<string,any>)=>String(i.materialLotId)))].map(async lotId=>{
    try{loadedLots[lotId]=await api({url:'/wms/material-lots/'+lotId})}catch{/* Keep the bound material lot identity when optional names cannot be read. */}
   }))
  }
  let loadedBatch:Record<string,any>={}
  if(auth.can('production:batch:view')&&fetched.mainBatchId){try{loadedBatch=await api({url:'/main-batches/'+fetched.mainBatchId})}catch{/* Server validates the active production source. */}}
  const loadedHistory=await allPages('/material-returns',{issueId:id});if(!current())return
  issue.value=fetched;history.value=loadedHistory;lotFacts.value=loadedLots;batchContext.value=loadedBatch
  if(!options.value.some(r=>String(r.id)===id))options.value.push(fetched)
 }catch(e){
  if(current()){if(preserveDraft){issue.value=previousIssue;history.value=previousHistory;lotFacts.value=previousLots;batchContext.value=previousBatch}else issue.value=null;await control.failure(e)}
 }finally{if(current())control.busy.value=false}
}
async function reloadConflict(){
 if(control.busy.value)return
 const id=issueId.value
 await load(true)
 if(id!==issueId.value)return
 reloaded.value=!control.error.value;control.conflict.value=true
}
function acknowledgeConflict(){if(reloaded.value&&!control.busy.value){control.clear();reloaded.value=false}}
function previous(id:string){return history.value.find(r=>String(r.issueItemId)===String(id))}
function remaining(row:Record<string,any>){return String(previous(String(row.id))?.remainingReturnQty??row.issuedQty??'0')}
function materialName(row:Record<string,any>){
 const lot=lotFacts.value[row.materialLotId],frozen=frozenPrescriptionItems(batchContext.value).find(f=>recipeId(f)===recipeId(row))
 return String(row.materialName??lot?.materialSnapshot?.materialName??frozen?.materialName??'物料名称读取受限')
}
function lotName(row:Record<string,any>){return String(lotFacts.value[row.materialLotId]?.lotNo??row.lotNo??'已绑定物料批次')}
function originalUnitName(row:Record<string,any>){return String(previous(String(row.id))?.issuedUnitName??row.unitName??'原出库单位')}
async function inOriginalUnit(row:Record<string,any>,amount:string,from:string){
 if(from===String(row.unitId))return convertWmsQuantity(amount,from,String(row.unitId),String(row.materialId??lotFacts.value[row.materialLotId]?.materialId??''),[],6)
 if(!auth.can('master:uom:view'))throw Error('当前账号无法读取换算依据，请使用原出库单位')
 const [rules,target]=await Promise.all([allPages('/unit-conversions',{fromUnitId:from,toUnitId:String(row.unitId)}),api<Record<string,any>>({url:'/units/'+row.unitId})])
 const conversions:WmsConversion[]=rules.map(r=>({fromUnitId:String(r.fromUnitId),toUnitId:String(r.toUnitId),materialId:r.materialId==null?null:String(r.materialId),factor:String(r.factor)}))
 const frozen=frozenPrescriptionItems(batchContext.value).find(f=>recipeId(f)===recipeId(row))
 const material=String(row.materialId??lotFacts.value[row.materialLotId]?.materialId??frozen?.materialId??'')
 return convertWmsQuantity(amount,from,String(row.unitId),material,conversions,typeof target.scale==='number'?target.scale:parseInt(String(target.scale),10))
}
async function submit(){
 if(control.busy.value||control.conflict.value||!auth.can('wms:issue:return'))return
 const source=issue.value,row=selectedItem.value,owner=loadTicket,path=route.fullPath
 const input={issueId:issueId.value,itemId:itemId.value,quantity:quantity.value,unitId:unitId.value,reason:reason.value,versionNo:source?.versionNo}
 const ownsIntent=()=>!disposed&&owner===loadTicket&&path===route.fullPath&&issue.value===source&&selectedItem.value===row&&issueId.value===input.issueId&&itemId.value===input.itemId&&quantity.value===input.quantity&&unitId.value===input.unitId&&reason.value===input.reason&&issue.value?.versionNo===input.versionNo
 control.busy.value=true;control.error.value=''
 try{
  if(!sourceReady.value)throw Error('该出库来源当前不可退料，请读取最新记录核对状态')
  if(!input.reason.trim()||!row||!isPositiveWmsQuantity(input.quantity)||!input.unitId)throw Error('请选择原出库明细，填写大于 0 且最多 6 位小数的退料数量、单位和原因')
  const original=await inOriginalUnit(row,input.quantity,input.unitId)
  if(!ownsIntent())return
  if(compareWmsQuantity(original,remaining(row))>0)throw Error('本次退料量超过该明细剩余可退量，请核对原单位和累计已退量')
  await control.mutate('/material-issues/'+source!.id+'/returns','POST',{versionNo:input.versionNo,reason:input.reason,items:[{issueItemId:input.itemId,quantity:input.quantity,unitId:input.unitId}]},input.versionNo)
  if(!ownsIntent())return
  saved.value=true;await router.push({path:'/wms/returns',query:{issueId:source!.id}})
 }catch(e){if(ownsIntent())await control.failure(e)}
 finally{if(!disposed&&owner===loadTicket&&path===route.fullPath)control.busy.value=false}
}
watch(issueId,()=>void load(),{immediate:true})
watch(itemId,id=>{unitId.value=String(issue.value?.items?.find((i:Record<string,any>)=>String(i.id)===String(id))?.unitId??'');quantity.value=''})
onBeforeUnmount(()=>{disposed=true;++loadTicket;++searchTicket})
onBeforeRouteLeave(()=>saved.value||(!quantity.value&&!reason.value)||window.confirm('离开将放弃未提交的退料输入，是否继续？'))
void search()
</script>

<template>
 <main data-ui-template="T2" class="admin-page master-page">
  <header class="admin-page-header"><div><h1>登记退料</h1></div></header>
  <a-alert v-if="control.error.value" type="error" :message="control.error.value" show-icon/>
  <a-alert v-if="control.conflict.value" type="warning" message="出库记录已变化，退料输入已保留。读取最新记录后，请核对数量并确认当前版本。">
   <template #action><a-button :disabled="control.busy.value" @click="reloadConflict">读取最新记录</a-button><a-button :disabled="control.busy.value||!reloaded" @click="acknowledgeConflict">确认已核对当前版本</a-button><span v-if="reloaded">当前版本 {{issue?.versionNo}}</span></template>
  </a-alert>
  <a-card title="原出库来源" class="form-section">
   <div class="master-form">
    <label><span class="form-field-label">原出库单 <span aria-hidden="true">*</span></span><a-select :value="issueId||undefined" :disabled="control.busy.value" :loading="control.busy.value" aria-label="原出库单" show-search :filter-option="false" @change="selectIssue" @search="search"><a-select-option v-for="o in options" :key="o.id" :value="o.id">{{o.issueNo}} · {{o.batchNo}} · {{o.productName}}</a-select-option></a-select></label>
    <label><span class="form-field-label">生产指令 / 产品</span><span>{{issue?[issue.batchNo,issue.productName].filter(Boolean).join(' · '):'请先选择原出库单'}}</span></label>
   </div>
  </a-card>
  <a-alert v-if="issue&&!sourceReady" type="warning" show-icon message="该出库来源当前不可退料。请核对出库状态、允许操作及生产指令状态。"/>
  <a-card v-if="issue" title="出库明细与退料数量" class="form-section">
   <a-table :data-source="issue.items" row-key="id" :pagination="false" :columns="[{title:'序号',key:'sequence'},{title:'物料',key:'material'},{title:'物料批次',key:'lot'},{title:'原出库量',key:'issuedQty'},{title:'已退 / 剩余可退量（原单位）',key:'returned'}]">
    <template #bodyCell="{column,record,index}">
     <template v-if="column.key==='sequence'">{{index+1}}</template>
     <template v-else-if="column.key==='material'">{{materialName(record)}}</template>
     <ReadReference v-else-if="column.key==='lot'" field="materialLotId" :value="record.materialLotId" :name="lotFacts[record.materialLotId]?.lotNo"/>
     <template v-else-if="column.key==='issuedQty'">{{formatQty(record.issuedQty)}} <ReadReference field="unitId" :value="record.unitId" :name="previous(record.id)?.issuedUnitName"/></template>
     <template v-else-if="column.key==='returned'">{{formatQty(previous(record.id)?.returnedQty??'0')}} / {{formatQty(remaining(record))}} <ReadReference field="unitId" :value="record.unitId" :name="previous(record.id)?.issuedUnitName"/></template>
    </template>
   </a-table>
   <p class="wms-return-hint">退料按原出库明细累计核对，不重新增加原领料申请的待发量。已投料数量及生产状态由服务端继续校验。</p>
   <div class="master-form">
    <label><span class="form-field-label">原出库明细 <span aria-hidden="true">*</span></span><a-select show-search option-filter-prop="label" v-model:value="itemId" aria-label="原出库明细" :disabled="control.busy.value"><a-select-option v-for="i in issue.items" :key="i.id" :value="i.id" :label="materialName(i)+' '+lotName(i)">{{materialName(i)}} · {{lotName(i)}} · 原出库 {{formatQty(i.issuedQty)}} {{originalUnitName(i)}}</a-select-option></a-select></label>
    <label><span class="form-field-label">本次退料量 <span aria-hidden="true">*</span></span><input v-model="quantity" class="master-native-input" aria-label="本次退料量" :disabled="control.busy.value" placeholder="大于 0，最多 6 位小数"/></label>
    <label><span class="form-field-label">退料单位 <span aria-hidden="true">*</span></span><ProcessLookup v-if="auth.can('master:uom:view')" v-model="unitId" :disabled="control.busy.value" resource="units" label="退料单位"/><ReadReference v-else field="unitId" :value="unitId"/></label>
    <label class="form-full-row"><span class="form-field-label">退料原因 <span aria-hidden="true">*</span></span><textarea v-model="reason" class="master-native-input" aria-label="退料原因" :disabled="control.busy.value" maxlength="1000"/></label>
   </div>
   <p v-if="itemId&&!selectedItem" role="alert" class="wms-return-hint">原选择的明细不在当前出库记录中，输入仍保留；请选择当前明细并重新核对数量。</p>
  </a-card>
  <footer class="t2-form-actions"><a-button type="primary" :loading="control.busy.value" :disabled="!sourceReady||control.conflict.value||!auth.can('wms:issue:return')" @click="submit">提交退料</a-button><a-button @click="router.push('/wms/returns')">取消</a-button></footer>
 </main>
</template>
<style scoped>.master-form :deep(.process-lookup){width:100%;min-width:0}.master-form :deep(.process-lookup .ant-select){width:100%}.wms-return-hint{font-size:12px;color:var(--ant-color-text-secondary,#64748b);margin:12px 0}</style>
