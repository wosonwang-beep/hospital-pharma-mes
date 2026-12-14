<script setup lang="ts">
import {computed,ref,watch} from 'vue'
import {useRouter} from 'vue-router'
import {api,type Page} from '../../api/http'
import {useAuthStore} from '../../stores/auth'
import IncomingFacts from './IncomingFacts.vue'
import {useImmediateModalFocus} from './useImmediateModalFocus'
import {incomingReferenceId,incomingReferenceSource} from './incomingReferenceSource'
import MaterialReleaseOverview from './MaterialReleaseOverview.vue'
import IncomingBusinessOverview from './IncomingBusinessOverview.vue'
import InspectionRecordOverview from './InspectionRecordOverview.vue'
import InspectionPrintPanel from '../../components/printing/InspectionPrintPanel.vue'
import InspectionReportOverview from './InspectionReportOverview.vue'
import {schemas,type IncomingRow} from './incomingModel'
import {detailLabel,detailDisplay,documentStatus,readSchemas,rows,selectFacts,summaryFields} from './incomingDetailModel'

const props=defineProps<{record:IncomingRow;resource:string}>()
const router=useRouter(),auth=useAuthStore()
const references=ref<Record<string,{name:string;row:IncomingRow;route?:string}>>({}),lookupNotices=ref<string[]>([])
const referenceLoading=ref(false),referenceAttempt=ref(0)
const compact=computed(()=>['inspection-tasks','inspection-reports'].includes(props.resource)),selectedItem=ref<IncomingRow|null>(null)
const itemModalFocus=useImmediateModalFocus(()=>!!selectedItem.value)
const qa=computed(()=>props.resource==='release')
const ordinary=computed(()=>!compact.value&&!qa.value)
const rootSchema=readSchemas
const missing=computed(()=>{
 const schema=schemas[rootSchema[props.resource]??'']
 return (schema?.required??[]).filter(k=>!['orgId','signingTargets'].includes(k)&&!Object.prototype.hasOwnProperty.call(props.record,k))
})
const invalidStatus=computed(()=>{
 const statuses=schemas[rootSchema[props.resource]??'']?.properties?.status?.enum
 return !!statuses&&props.record.status!==undefined&&!statuses.includes(String(props.record.status))
})
const summary=computed(()=>selectFacts(props.record,ordinary.value?summaryFields.filter(k=>!['versionNo','recordStatus'].includes(k)):summaryFields))
const request=computed(()=>props.resource==='inspection-requests'?props.record:references.value[`inspectionRequestId:${props.record.inspectionRequestId}`]?.row)
const lotId=computed(()=>props.record.materialLotId??request.value?.materialLotId)
const lot=computed(()=>references.value[`materialLotId:${lotId.value}`]?.row)
const linked=computed(()=>Object.values(references.value).filter((r,i,all)=>r.route&&all.findIndex(x=>x.route===r.route)===i))
function inspectionObjectDetailLabel(key:string){return props.resource==='inspection-requests'&&key==='materialLotId'?'检验对象':detailLabel(key)}
function valueLabel(key:string,value:unknown){
 if(key==='status'&&invalidStatus.value&&value===props.record.status)return documentStatus(props.resource,props.record)
 const ref=references.value[`${key}:${value}`]
 return ref?(ordinary.value?ref.name:`${ref.name}（ID ${value}）`):detailDisplay(key,value)
}
const mappings:Record<string,{url:string;permission:string;route?:string}>={
 inspectionRequestId:{url:'/quality/inspection-requests',permission:'qms:inspection-request:view',route:'/quality/inspection-requests'},
 sampleId:{url:'/quality/samples',permission:'qms:test:view',route:'/quality/samples'},
 samplingTaskId:{url:'/quality/sampling-tasks',permission:'qms:sampling:view',route:'/quality/sampling-tasks'},
 materialLotId:{url:'/wms/material-lots',permission:'wms:inventory:view',route:'/wms/material-lots'},
 receiptId:{url:'/wms/receipts',permission:'wms:receipt:view',route:'/wms/receipts'},
 qcSpecificationVersionId:{url:'/quality/specifications',permission:'qms:specification:view',route:'/quality/specifications'},
 inspectionReportId:{url:'/quality/inspection-reports',permission:'qms:report:view',route:'/quality/inspection-reports'},
 supersedesReportId:{url:'/quality/inspection-reports',permission:'qms:report:view',route:'/quality/inspection-reports'},
 approvedInvestigationId:{url:'/deviations',permission:'qms:deviation:view',route:'/deviations'},
 dispositionInvestigationId:{url:'/deviations',permission:'qms:deviation:view',route:'/deviations'},
 activeInvestigationId:{url:'/deviations',permission:'qms:deviation:view',route:'/deviations'},
 investigationId:{url:'/deviations',permission:'qms:deviation:view',route:'/deviations'},
 sourceLocationId:{url:'/locations',permission:'wms:inventory:view'},
 sourceContainerId:{url:'/containers',permission:'wms:inventory:view'},
}
for(const key of ['assignedTo','performedBy','requestedBy','submittedBy','acceptedBy','sampledBy','receivedBy','reviewedBy','approvedBy','recordedBy','decidedBy','closedBy','decisionBy','investigatedBy','warehouseConfirmedBy','createdBy','updatedBy'])mappings[key]={url:'/users',permission:'iam:user:view'}
for(const key of ['unitId','requestedUnitId','resultUnitId','plannedUnitId'])mappings[key]={url:'/units',permission:'master:uom:view'}
mappings.instrumentId={url:'/equipment',permission:'master:equipment:view'}
function referenceName(row:IncomingRow){
 const snap=row.materialSnapshot as IncomingRow|undefined
 return String(row.requestNo??row.samplingTaskNo??row.sampleNo??row.reportNo??row.deviationNo??row.receiptNo??row.lotNo??row.displayName??row.unitName??row.unitCode??row.equipmentName??row.equipmentCode??row.locationName??row.locationCode??row.containerCode??(row.specificationName??snap?.materialName)??row.id)
}
let generation=0
watch([()=>props.record,referenceAttempt],async ([record],previous)=>{
 const current=++generation,found:typeof references.value={},notices=new Set<string>(),seen=new Set<string>(),cache=new Map<string,Promise<IncomingRow>>()
 references.value={};lookupNotices.value=[];referenceLoading.value=true
 if(record!==previous?.[0]){selectedItem.value=null}
 async function visit(value:unknown):Promise<void>{
  if(!value||typeof value!=='object')return
  if(Array.isArray(value)){await Promise.all(value.map(visit));return}
  await Promise.all(Object.entries(value).map(async([key,v])=>{
   const map=mappings[key],id=incomingReferenceId(v)
   if(map&&id){
    const identity=`${key}:${id}`;if(seen.has(identity))return;seen.add(identity)
    if(!auth.can(map.permission)){notices.add(`${detailLabel(key)}：无关联读取权限，保留原始ID。`);return}
    try{
     const url=`${map.url}/${id}`;let pending=cache.get(url);if(!pending){pending=api<IncomingRow>({url});cache.set(url,pending)}
     const row=await pending;found[identity]={name:referenceName(row),row,route:map.route?`${map.route}/${id}`:undefined}
     // Follow bounded source references; never replace signed item snapshots.
     await visit(incomingReferenceSource(key,row))
     if(key==='qcSpecificationVersionId')for(const item of rows(row.items)){const id=item.specificationItemId??item.id;found[`qcSpecificationItemId:${id}`]={name:String(item.itemName??item.itemCode??id),row:item}}
    }catch{notices.add(`${detailLabel(key)}：关联记录暂不可读取，保留原始ID。`)}
   }else if(key!=='signatureEvidence'&&key!=='signingTargets')await visit(v)
  }))
 }
 await visit(record)
 // Resolve existing execution/result references from the existing org-scoped task read model.
 if(['deviations','inspection-reports'].includes(props.resource)&&auth.can('qms:test:view')){
  const requestRow=found[`inspectionRequestId:${record.inspectionRequestId}`]?.row
  const filter=record.inspectionRequestId?{inspectionRequestId:record.inspectionRequestId}:record.materialLotId?{materialLotId:record.materialLotId}:undefined
  if(filter)try{
   let page=0,total=0
   do{
    const result=await api<Page<IncomingRow>>({url:'/quality/inspection-tasks',params:{...filter,page,size:50}});total=result.total
    for(const task of result.items)for(const item of rows(task.items)){
     if(props.resource==='inspection-reports') { await visit(selectFacts(item,['unitId'])); for(const e of rows(item.executions))await visit(selectFacts(e,['performedBy'])) }
     const target={name:String(item.itemName??item.itemCode??item.id),row:item,route:`/quality/inspection-tasks/${task.id}`}
     found[`inspectionItemId:${item.id}`]=target
     for(const execution of rows(item.executions)){
      for(const key of ['testExecutionId','originalExecutionId'])found[`${key}:${execution.id}`]={name:`${task.inspectionTaskNo} · 执行 ${execution.attemptNo}`,row:execution,route:target.route}
      for(const revision of rows(execution.revisions))for(const key of ['originalResultRevisionId','selectedResultRevisionId','resultRevisionId','previousRevisionId','reviewedResultIds'])found[`${key}:${revision.id}`]={name:`${task.inspectionTaskNo} · 结果版本 ${revision.revisionNo} · ${detailDisplay('resultConclusion',revision.resultConclusion)}`,row:revision,route:target.route}
     }
    }
    page++
   }while(page*50<total&&current===generation)
   if(requestRow)await visit(selectFacts(requestRow,['qcSpecificationVersionId','requestedUnitId']))
  }catch{notices.add('关联检验记录暂不可读取，保留原始引用。')}
 }
 if(current===generation){references.value=found;lookupNotices.value=[...notices];referenceLoading.value=false}
},{immediate:true})
const gateNames:Record<string,string>={INVENTORY_FROZEN:'物料批库存已冻结',EXPIRED:'物料批已过有效期',APPROVED_REPORT_REQUIRED:'缺少唯一有效的已批准检验报告',APPROVED_PASS_REPORT_REQUIRED:'检验报告尚未批准或综合结论不合格',REPORT_LOT_MISMATCH:'检验报告与当前物料批不一致',REPORT_SUPERSEDED:'检验报告已被后续报告替代',RECEIPT_INCOMPLETE:'收货记录尚未完成',INVESTIGATION_OPEN:'存在尚未关闭的来料调查',ORIGINAL_FAIL_UNRESOLVED:'存在未闭环解决的原始检验不合格项',DISPOSITION_NOT_ACCEPTED:'关联质量调查处置尚未允许放行',INVESTIGATION_SIGNATURE_INVALID:'关联质量调查电子签名无效',REPORT_NOT_APPROVED:'缺少已批准检验报告',REPORT_REQUIRED:'缺少所需检验报告',REPORT_EVIDENCE_CHANGED:'报告关联证据已发生变化',REPORT_EVIDENCE_INVALID:'报告关联证据不满足要求',LOT_FROZEN:'物料批已冻结',LOT_EXPIRED:'物料批已过有效期',RETEST_DUE:'物料批已到复验期',QUALITY_STATE:'当前质量状态不允许放行'}
function gateText(row:IncomingRow){const code=String(row.code??'');const family=code.split(':')[0]??code;return gateNames[code]??gateNames[family]??(row.message&&row.message!==row.code?String(row.message):'当前质量放行条件未满足，请查看完整证据')}
</script>

<!-- Ordinary documents select T3; the existing material decision route selects T6. -->
<template><div class="incoming-document" :data-ui-template="qa?'T6':'T3'">
 <a-alert v-if="missing.length||invalidStatus" type="warning" show-icon message="详情响应不完整或状态不符合当前契约，请重新加载并核对数据来源。" :description="invalidStatus?`未识别业务状态：${record.status}`:`缺少：${missing.map(detailLabel).join('、')}`"/>
 <a-alert v-if="referenceLoading" type="info" show-icon message="正在读取关联来源，数量、单位和人员信息加载中。"/>
 <a-alert v-else-if="lookupNotices.length" type="warning" show-icon message="部分关联来源尚未读取成功；下方空值不代表原始记录缺失。"><template #description><p v-for="notice in lookupNotices" :key="notice">{{notice}}</p><a-button size="small" @click="referenceAttempt++">重试关联信息</a-button></template></a-alert>
 <InspectionRecordOverview v-if="resource==='inspection-tasks'" :record="record" :request="request" :lot="lot" :references="references" :value-label="valueLabel" @view-item="selectedItem=$event"/>
 <InspectionReportOverview v-if="resource==='inspection-reports'" :record="record" :request="request" :lot="lot" :references="references"/>
 <div v-if="resource==='inspection-reports'&&record.id" class="report-print-wrap"><InspectionPrintPanel :business-id="String(record.id)" :approved="record.status==='APPROVED'&&record.recordStatus==='APPROVED'"/></div>
 <a-card v-if="ordinary" title="关键事实" class="form-section"><IncomingFacts :value="summary" :label-formatter="inspectionObjectDetailLabel" :value-formatter="valueLabel"/><div v-if="lot" class="related-context"><span>内部批号：{{lot.lotNo}}</span><span>供应商批号：{{lot.supplierLotNo??'—'}}</span><span>质量状态：{{detailDisplay('qualityStatus',lot.qualityStatus)}}</span></div></a-card>
 <IncomingBusinessOverview v-if="ordinary" :record="record" :resource="resource" :value-label="valueLabel"/>
 <MaterialReleaseOverview v-if="qa" :record="record" :lot="lot" :gate-text="gateText"><template #actions><slot name="decision-actions"/></template></MaterialReleaseOverview>
 <a-card v-if="ordinary||qa||resource==='inspection-reports'" title="关联单据" class="form-section" :class="{'report-aligned-block':resource==='inspection-reports'}"><a-space wrap><a-button v-for="r in linked" :key="r.route" type="link" @click="router.push(r.route!)">{{r.name}}</a-button><a-button v-if="resource==='inspection-reports'&&record.status==='APPROVED'&&lotId&&auth.can('qa:material-release:view')" type="link" @click="router.push(`/qa/material-lots/${lotId}/review`)">进入物料放行审查</a-button></a-space></a-card>
 <a-modal :wrap-class-name="itemModalFocus.wrapClass" :focus-trigger-after-close="false" @after-close="itemModalFocus.afterClose" :footer="null" :open="!!selectedItem" :title="`${selectedItem?.itemName??'检验项目'} · 完整检验详情`" width="min(900px, 100vw)" @cancel="selectedItem=null"><IncomingFacts v-if="selectedItem" :value="selectedItem" :label-formatter="detailLabel" :value-formatter="valueLabel"/></a-modal>
</div></template>
<style scoped>
.evidence-toggle{width:100%;display:flex;align-items:center;justify-content:space-between;gap:16px;text-align:left;background:#fff;border:1px solid var(--mes-ui-border,#e8edf3);border-radius:10px;padding:20px;color:#26364d;margin-bottom:16px;cursor:pointer;font:inherit}.evidence-toggle strong{display:block;font-size:14px;font-weight:600}.evidence-toggle small{display:block;font-size:12px;color:#66758a;margin-top:6px}.evidence-toggle:focus-visible{outline:2px solid #1677ff;outline-offset:2px}
.incoming-document{min-width:0}.document-section{border-top:1px solid var(--mes-border,#e8edf3);padding-top:16px;margin-top:16px;min-width:0}.document-section:first-child{border-top:0;margin-top:0;padding-top:0}h3,h4{font-size:15px;font-weight:600;margin:0 0 12px}.result-version{margin-top:16px;padding:16px;border:1px solid var(--mes-border,#e8edf3);border-radius:8px;min-width:0}.result-comparison,.decision-grid{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:16px}.result-comparison>section{min-width:0}.related-context{display:flex;flex-wrap:wrap;gap:12px;margin-top:12px}.muted,details{color:#596778;font-size:12px}p{overflow-wrap:anywhere}details{margin-top:12px}details summary{cursor:pointer}@media(max-width:767px){.result-comparison,.decision-grid{grid-template-columns:minmax(0,1fr)}.result-version{padding:12px}}
.evidence-toggle>span:last-child{flex-shrink:0;white-space:nowrap}
.report-print-wrap,.report-aligned-block{max-width:960px;width:100%;margin-inline:auto}.report-print-wrap{margin-top:16px}
</style>
