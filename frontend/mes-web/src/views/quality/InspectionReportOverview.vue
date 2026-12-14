<script setup lang="ts">
import {computed} from 'vue'
import {useRouter} from 'vue-router'
import {display,type IncomingRow} from './incomingModel'
import {rows,inspectionSummaryRows,documentStatus,detailDisplay} from './incomingDetailModel'
import InspectionReportDocument, {type ReportIdentityRow} from './InspectionReportDocument.vue'
import {formatReportConclusion,formatReportDate,formatResultWithUnit,normalizeNumericDisplay,type InspectionReportItemRow} from './inspectionReportModel'

const props=defineProps<{record:IncomingRow;request?:IncomingRow;lot?:IncomingRow;references:Record<string,{name:string;row:IncomingRow;route?:string}>}>()
const router=useRouter()

function name(key:string,id:unknown){return id==null?'—':props.references[`${key}:${id}`]?.name||'关联信息暂不可读取'}
function beijingTime(value:unknown){return value?detailDisplay('reviewedAt',value):'—'}
function open(key:string,id:unknown){const route=props.references[`${key}:${id}`]?.route;if(route)void router.push(route)}

const materialSnap=computed(()=>(props.lot?.materialSnapshot??{}) as IncomingRow)
const sourceSnap=computed(()=>(props.lot?.sourceSnapshot??{}) as IncomingRow)
const itemDetails=computed(()=>rows(props.record.items).map((item,index)=>{
 const source=props.references[`inspectionItemId:${item.inspectionItemId}`]?.row
 const result=(item.result??{}) as IncomingRow
 const standardText=source?inspectionSummaryRows([source])[0]!.standard:'关联标准暂不可读取'
 const unitText=result.resultUnitId!=null?name('resultUnitId',result.resultUnitId):''
 const rawResult=result.resultNumeric!=null?normalizeNumericDisplay(result.resultNumeric):result.resultText
 const formattedResult=rawResult!=null&&rawResult!==''?formatResultWithUnit(rawResult,unitText):'—'
 return {
  item,
  source,
  result,
  row: {
   id: String(item.id ?? `item-${index}`),
   group: typeof item.itemGroup==='string'?item.itemGroup:null,
   name: String(source?.itemName??name('qcSpecificationItemId',item.qcSpecificationItemId)),
   standard: standardText,
   result: formattedResult,
   conclusion: typeof result.effectiveConclusion==='string'?result.effectiveConclusion:null
  } as InspectionReportItemRow
 }
}))

const reportItems=computed(()=>itemDetails.value.map(entry=>entry.row))
const sampleIds=computed(()=>[...new Set(itemDetails.value.map(i=>i.result.sampleId).filter(v=>v!=null))])
const sampleRows=computed(()=>sampleIds.value.map(id=>props.references[`sampleId:${id}`]?.row).filter((v):v is IncomingRow=>!!v))
const executionRows=computed(()=>itemDetails.value.map(i=>props.references[`testExecutionId:${i.result.testExecutionId}`]?.row).filter((v):v is IncomingRow=>!!v))
const analysts=computed(()=>[...new Set(executionRows.value.map(e=>e.performedBy).filter(v=>v!=null))])
const dates=computed(()=>[...new Set(executionRows.value.map(e=>e.completedAt).filter(v=>v!=null))])
const reportDate=computed(()=>formatReportDate(props.record.approvedAt??props.record.reviewedAt??dates.value[0]??props.record.createdAt))
const lotDisplay=computed(()=>props.lot?.lotNo?String(props.lot.lotNo):(props.request?.materialLotId?'批号暂不可读取':'—'))
const supplierName=computed(()=>String(sourceSnap.value.supplierName??'—'))
const manufacturerName=computed(()=>String(sourceSnap.value.manufacturerName??'—'))
const manufacturerLotNo=computed(()=>String(props.lot?.manufacturerLotNo??props.lot?.supplierLotNo??'—'))
const requestedQtyText=computed(()=>{
 const qty=props.request?.requestedQuantity
 const pkgs=props.request?.requestedPackageCount
 if(qty==null&&pkgs==null)return '—'
 const unitText=props.request?.requestedUnitId!=null?name('requestedUnitId',props.request.requestedUnitId):''
 const qtyPart=qty!=null?formatResultWithUnit(normalizeNumericDisplay(qty),unitText):''
 const pkgPart=pkgs!=null?`${pkgs} 件`:''
 return [qtyPart,pkgPart].filter(Boolean).join(' / ')||'—'
})
const manufactureDateText=computed(()=>formatReportDate(props.lot?.manufactureDate))
const expiryRetestText=computed(()=>{
 const exp=props.lot?.expiryDate?formatReportDate(props.lot.expiryDate):''
 const ret=props.lot?.retestDate?formatReportDate(props.lot.retestDate):''
 if(exp&&ret)return `${exp}（复验期 ${ret}）`
 if(exp)return exp
 if(ret)return `复验期 ${ret}`
 return '—'
})
const sampleDatesText=computed(()=>{
 const sampled=[...new Set(sampleRows.value.map(s=>s.sampledAt).filter(Boolean).map(formatReportDate))]
 const received=[...new Set(sampleRows.value.map(s=>s.receivedAt).filter(Boolean).map(formatReportDate))]
 if(sampled.length&&received.length)return sampled.join('、')===received.join('、')?sampled.join('、'):`取样 ${sampled.join('、')} / 收样 ${received.join('、')}`
 if(received.length)return `收样 ${received.join('、')}`
 if(sampled.length)return `取样 ${sampled.join('、')}`
 return '—'
})
const testDateText=computed(()=>{
 const formatted=[...new Set(dates.value.map(formatReportDate).filter(d=>d&&d!=='—'))].sort()
 if(!formatted.length)return '—'
 return formatted.length===1?formatted[0]!:`${formatted[0]} ～ ${formatted[formatted.length-1]}`
})
const scopeText=computed(()=>{
 const count=reportItems.value.length
 const reqType=props.request?.requestType??props.record.requestType
 const typeLabel=reqType?display(reqType):''
 if(!count)return typeLabel||'—'
 return typeLabel?`${typeLabel}（共 ${count} 项）`:`共 ${count} 项`
})
const basisText=computed(()=>{
 const specId=props.request?.qcSpecificationVersionId
 if(specId==null)return '—'
 const ref=props.references[`qcSpecificationVersionId:${specId}`]
 if(!ref)return '关联信息暂不可读取'
 const basisRef=ref.row?.basisReference?String(ref.row.basisReference).trim():''
 return basisRef&&!ref.name.includes(basisRef)?`${ref.name}（${basisRef}）`:ref.name
})
const analystsText=computed(()=>analysts.value.length?analysts.value.map(id=>name('performedBy',id)).join('、'):'—')
const reviewersText=computed(()=>name('reviewedBy',props.record.reviewedBy))
const conclusionState=computed<'PASS'|'FAIL'|'PENDING'>(()=>props.record.overallResult==='PASS'?'PASS':props.record.overallResult==='FAIL'?'FAIL':'PENDING')

const identityRows=computed<ReportIdentityRow[]>(()=>[
 {leftLabel:'物料名称',leftValue:String(materialSnap.value.materialName??'—'),rightLabel:'规格',rightValue:String(materialSnap.value.specification??'—')},
 {leftLabel:'物料批号',leftKey:'lotNo',leftValue:lotDisplay.value,rightLabel:'包装规格',rightValue:String(materialSnap.value.packSpec??'—')},
 {leftLabel:'供应商',leftValue:supplierName.value,rightLabel:'生产厂家',rightValue:manufacturerName.value},
 {leftLabel:'厂家批号',leftValue:manufacturerLotNo.value,rightLabel:'请验数量',rightValue:requestedQtyText.value},
 {leftLabel:'生产日期',leftValue:manufactureDateText.value,rightLabel:'效期 / 复验',rightValue:expiryRetestText.value},
 {leftLabel:'请验单',leftKey:'request',rightLabel:'样品编号',rightKey:'samples'},
 {leftLabel:'取/收样日期',leftValue:sampleDatesText.value,rightLabel:'检验日期',rightValue:testDateText.value},
 {leftLabel:'检验类型',leftValue:scopeText.value,rightLabel:'报告日期',rightValue:reportDate.value},
 {leftLabel:'检验依据',leftKey:'basis',leftValue:basisText.value,fullSpan:true}
])
</script>
<!-- UI Template: T3. Incoming material inspection report in frozen 3-column paper style. -->
<template>
 <div class="report-overview">
  <InspectionReportDocument
   title="原辅料检验报告书"
   :organization-name="typeof record.organizationName==='string'?record.organizationName:null"
   :report-no="record.reportNo!=null?String(record.reportNo):null"
   :identity-rows="identityRows"
   :items="reportItems"
   :conclusion-text="formatReportConclusion(record.overallResult)"
   :conclusion-state="conclusionState"
   disclaimer="按请验时冻结的质量标准版本汇总已复核的选定结果。QC合格不代表物料已获QA放行。"
   :analysts-text="analystsText"
   :reviewers-text="reviewersText"
   empty-text="暂无报告项目"
  >
   <template #toolbar-links>
    <a-tag color="blue">原料检验报告</a-tag>
    <span>当前状态：<a-tag :color="record.status==='APPROVED'?'green':'blue'">{{documentStatus('inspection-reports',record)}}</a-tag></span>
    <span v-if="record.supersedesReportId">替代前序报告：<a-button v-if="references[`supersedesReportId:${record.supersedesReportId}`]?.route" type="link" size="small" @click="open('supersedesReportId',record.supersedesReportId)">{{name('supersedesReportId',record.supersedesReportId)}}</a-button><template v-else>{{name('supersedesReportId',record.supersedesReportId)}}</template></span>
   </template>
   <template #cell-lotNo><span>{{lotDisplay}}</span></template>
   <template #cell-request>
    <a-button v-if="references[`inspectionRequestId:${record.inspectionRequestId}`]?.route" type="link" @click="open('inspectionRequestId',record.inspectionRequestId)">{{name('inspectionRequestId',record.inspectionRequestId)}}</a-button>
    <span v-else>{{name('inspectionRequestId',record.inspectionRequestId)}}</span>
   </template>
   <template #cell-samples>
    <span v-if="!sampleIds.length">—</span>
    <template v-for="id in sampleIds" :key="String(id)">
     <a-button v-if="references[`sampleId:${id}`]?.route" type="link" @click="open('sampleId',id)">{{name('sampleId',id)}}</a-button>
     <span v-else>{{name('sampleId',id)}}</span>
    </template>
   </template>
   <template #cell-basis><span>{{basisText}}</span></template>
  </InspectionReportDocument>
  <a-card title="审批信息" class="form-section report-approval-card">
   <div class="approval-grid">
    <section><h3>复核人</h3><strong>{{name('reviewedBy',record.reviewedBy)}}</strong></section>
    <section><h3>复核时间（北京时间）</h3><span :title="record.reviewedAt?String(record.reviewedAt):''">{{beijingTime(record.reviewedAt)}}</span></section>
    <section><h3>批准人</h3><strong>{{name('approvedBy',record.approvedBy)}}</strong></section>
    <section><h3>批准时间（北京时间）</h3><span :title="record.approvedAt?String(record.approvedAt):''">{{beijingTime(record.approvedAt)}}</span></section>
    <section><h3>审批状态</h3><a-tag :color="record.status==='APPROVED'?'green':'blue'">{{documentStatus('inspection-reports',record)}}</a-tag></section>
   </div>
  </a-card>
 </div>
</template>
<style scoped>
.report-overview{display:flex;flex-direction:column;gap:16px}
.report-approval-card{max-width:960px;width:100%;margin:0 auto}
#app .report-overview :deep(.ant-card-head){min-height:40px;padding-inline:16px}
#app .report-overview :deep(.ant-card-body){padding:12px 16px}
#app .report-overview :deep(.ant-tag-green){background:#e1f7e9;color:#23834b;border:0}
.approval-grid{display:grid;grid-template-columns:1fr 1.4fr 1fr 1.4fr 1fr;gap:16px;font-size:13px}
.approval-grid h3{font-size:12px;font-weight:400;color:#66758a;margin:0 0 8px}
.approval-grid section{min-width:0;overflow-wrap:anywhere}
</style>
