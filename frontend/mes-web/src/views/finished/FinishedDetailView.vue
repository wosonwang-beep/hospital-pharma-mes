<script setup lang="ts">
import {computed,ref,watch,onBeforeUnmount} from 'vue'
import {FileTextOutlined,CheckCircleOutlined,CloseCircleOutlined,InfoCircleOutlined} from '@ant-design/icons-vue'
import {useRoute,useRouter,onBeforeRouteLeave,onBeforeRouteUpdate} from 'vue-router'
import {api} from '../../api/http'
import {useControlledRequest} from '../../api/controlled'
import {useAuthStore} from '../../stores/auth'
import IncomingReferencePicker from '../quality/IncomingReferencePicker.vue'
import ReadReference from '../master/ReadReference.vue'
import TableOverflowHint from '../../components/TableOverflowHint.vue'
import {inspectionSummaryRows} from '../quality/incomingDetailModel'
import {display} from '../quality/incomingModel'
import {formatReportConclusion,formatReportDate,formatResultWithUnit,groupReportItems,normalizeNumericDisplay,type InspectionReportItemRow} from '../quality/inspectionReportModel'
import FinishedReferencePicker from './FinishedReferencePicker.vue'
import {definitions,labels,status,commandBody,commands,canAct,inboundCreateBody,type Row,type Command} from './model'
const route=useRoute(),router=useRouter(),auth=useAuthStore(),request=useControlledRequest(),{error,busy,conflict}=request,record=ref<Row>({}),form=ref<Row>({}),action=ref(''),password=ref(''),signatureOpen=ref(false)
const linkedInspection=ref<Row|null>(null),linkedInspectionError=ref('')
const reportPreview=ref(false),reportRequestContext=ref<Row|null>(null),reportUnits=ref<Record<string,string>>({}),reportUsers=ref<Record<string,string>>({})
const isFinishedReport=computed(()=>!create.value&&String(route.meta.resource)==='reports'&&!!record.value.summary)
const simpleInspectionDocument=computed(()=>['requests','reports'].includes(String(route.meta.resource)))
const def=computed(()=>definitions[String(route.meta.resource)]!),create=computed(()=>route.meta.mode==='create'),command=computed<Command|undefined>(()=>create.value?def.value.create:action.value==='RECEIVE_SAMPLE'?commands.reason:def.value.actions[action.value]?.command),actions=computed(()=>Object.entries(def.value.actions).filter(([key,a])=>canAct(record.value,key,auth.can(a.permission)))),sample=computed(()=>record.value.sample as Row|undefined),resultItems=computed(()=>record.value.summary?.items??[])
const signed=computed(()=>command.value?.signed),source=computed(()=>action.value==='RECEIVE_SAMPLE'?sample.value!:record.value)
const factGroups=computed(()=>[
 {title:'来源信息',fields:['mainBatchId','productId','inboundRequestId','inspectionRequestId','materialLotId']},
 {title:route.meta.resource==='sampling'?'取样信息':route.meta.resource==='reports'?'质量标准':'单据信息',fields:['quantity','unitId','locationId','receivingParty','samplingLocation','samplingMethod','qcSpecificationVersionId']}
].map(group=>({...group,fields:group.fields.filter(field=>record.value[field]!=null)})).filter(group=>group.fields.length))
const flowRecords=computed(()=>[
 {title:'创建记录',actor:'createdBy',time:'createdAt'},
 {title:'提交记录',actor:'submittedBy',time:'submittedAt'},
 {title:route.meta.resource==='shipments'?'发货确认':'仓库确认',actor:'confirmedBy',time:'confirmedAt'},
 {title:'QC接收',actor:'acceptedBy',time:'acceptedAt'},
 {title:'取样执行',actor:'sampledBy',time:'sampledAt'},
 {title:'报告生成',actor:'generatedBy',time:'generatedAt'},
 {title:'报告审批',actor:'approvedBy',time:'approvedAt'}
].filter(entry=>record.value[entry.actor]!=null||record.value[entry.time]!=null))
const formGroups=computed(()=>[
 {title:create.value?'基本信息':'执行信息',fields:command.value?.fields.filter(field=>!['locationId','quantity','unitId','receivingParty','reason','samplingMethod'].includes(field))??[]},
 {title:action.value==='SAMPLE'?'取样数量':'数量与库位',fields:command.value?.fields.filter(field=>['locationId','quantity','unitId','receivingParty'].includes(field))??[]},
 {title:action.value==='SAMPLE'?'取样方法与原因':'操作说明',fields:command.value?.fields.filter(field=>['samplingMethod','reason'].includes(field))??[]}
].filter(group=>group.fields.length))
const actionTitle=computed(()=>create.value?'新增'+def.value.title:action.value==='RECEIVE_SAMPLE'?'QC接收样品':def.value.actions[action.value]?.title)
function tone(value:string){return ['PASS','APPROVED','COMPLETED','CONFIRMED','RECEIVED'].includes(value)?'green':['FAIL','CANCELLED'].includes(value)?'red':['SUBMITTED','GENERATED'].includes(value)?'orange':['ACCEPTED','IN_TEST'].includes(value)?'blue':undefined}
function factName(field:string){return field==='mainBatchId'?record.value.batch?.batchNo:field==='productId'?(record.value.finishedProduct?.productSnapshot?.productName??record.value.sourceSnapshot?.productSnapshot?.productName??record.value.batch?.productName):field==='materialLotId'?record.value.lot?.lotNo:undefined}
function displayTime(value:unknown){if(!value)return '—';const date=new Date(String(value));return Number.isNaN(date.getTime())?String(value):new Intl.DateTimeFormat('zh-CN',{timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false}).format(date)}
function businessQty(value:unknown){if(value==null||value==='')return '—';const raw=String(value);return /^-?\d+(?:\.\d+)?$/.test(raw)?raw.replace(/(\.\d*?[1-9])0+$|\.0+$/,'$1'):raw}
const finishedProductSnapshot=computed<Row>(()=>{
 const req=reportRequestContext.value
 return (req?.specificationSnapshot?.productSnapshot??req?.batch?.finishedProductSnapshot??record.value.finishedProduct?.productSnapshot??record.value.sourceSnapshot?.productSnapshot??{}) as Row
})
function trimStorageDecimals(value:unknown){if(value==null||value==='')return value;const s=String(value).trim();return /^-?\d+\.\d{4,}$/.test(s)?normalizeNumericDisplay(s):s}
const finishedReportRows=computed<InspectionReportItemRow[]>(()=>resultItems.value.map((r:Row,idx:number)=>{
 const std=(r.standard??{}) as Row
 const cleanStd={...std,lowerLimit:trimStorageDecimals(std.lowerLimit),upperLimit:trimStorageDecimals(std.upperLimit)}
 const eff=(r.effectiveResult??null) as Row|null
 const unitId=eff?.resultUnitId??std.unitId
 const unitName=unitId!=null?reportUnits.value[String(unitId)]:undefined
 const rawVal=eff?.resultNumeric!=null?normalizeNumericDisplay(eff.resultNumeric):eff?.resultText
 return {
  id:String(std.specificationItemId??`fitem-${idx}`),
  group:typeof std.itemGroup==='string'?std.itemGroup:null,
  name:String(std.itemName??std.testCode??'—'),
  standard:inspectionSummaryRows([cleanStd])[0]?.standard??'—',
  result:rawVal!=null&&rawVal!==''?formatResultWithUnit(rawVal,unitName):'—',
  conclusion:typeof r.conclusion==='string'?r.conclusion:null
 }
}))
const finishedReportSections=computed(()=>groupReportItems(finishedReportRows.value))
const finishedSamplingDate=computed(()=>{
 const samplingRecords=(record.value.summary?.samplingRecords??[]) as Row[]
 const samples=(record.value.summary?.samples??[]) as Row[]
 return formatReportDate(samplingRecords[0]?.sampledAt??samples[0]?.sampledAt)
})
const finishedSampleDate=computed(()=>{
 const samples=(record.value.summary?.samples??[]) as Row[]
 const samplingRecords=(record.value.summary?.samplingRecords??[]) as Row[]
 return formatReportDate(samples[0]?.receivedAt??samples[0]?.sampledAt??samplingRecords[0]?.sampledAt)
})
const finishedReportDate=computed(()=>formatReportDate(record.value.approvedAt??record.value.generatedAt??record.value.createdAt))
const finishedReportBasis=computed(()=>{
 const spec=(record.value.summary?.specification??reportRequestContext.value?.specificationSnapshot?.specification??{}) as Row
 const name=String(spec.specificationName??'').trim()
 const basisRef=String(spec.basisReference??'').trim()
 if(name&&basisRef&&!name.includes(basisRef))return `${name}（${basisRef}）`
 return basisRef||name||'—'
})
const finishedAnalystsText=computed(()=>{
 const ids=[...new Set((resultItems.value as Row[]).map(r=>r.effectiveResult?.recordedBy).filter((v):v is string|number=>v!=null).map(String))]
 return ids.length?ids.map(id=>reportUsers.value[id]||'关联人员暂不可读取').join('、'):'—'
})
const finishedReviewersText=computed(()=>{
 const ids=[...new Set((resultItems.value as Row[]).flatMap(r=>((r.effectiveResult?.reviews??[]) as Row[]).map(rv=>rv.reviewedBy)).filter((v):v is string|number=>v!=null).map(String))]
 return ids.length?ids.map(id=>reportUsers.value[id]||'关联人员暂不可读取').join('、'):'—'
})
const finishedBatch=computed<Row>(()=>(reportRequestContext.value?.batch??record.value.batch??{}) as Row)
const finishedBatchNo=computed(()=>String(finishedBatch.value.batchNo??'—'))
const finishedWorkshop=computed(()=>String(record.value.workshop??finishedBatch.value.workshop??'—'))
const finishedProductName=computed(()=>String(finishedProductSnapshot.value.productName??finishedBatch.value.productName??'—'))
const finishedProductSpec=computed(()=>String(finishedProductSnapshot.value.specification??'—'))
const finishedProductPackaging=computed(()=>{
 const dosage=String(finishedProductSnapshot.value.dosageForm??'').trim()
 const pack=String(finishedProductSnapshot.value.packSpec??finishedProductSnapshot.value.packaging??'').trim()
 if(dosage&&pack&&dosage!==pack)return `${dosage} / ${pack}`
 return pack||dosage||'—'
})
const finishedBatchQty=computed(()=>{
 const qty=finishedBatch.value.plannedQty
 if(qty==null||qty==='')return '—'
 const unitId=finishedBatch.value.unitId??finishedBatch.value.finishedBaseUnitId
 const unitName=unitId!=null?reportUnits.value[String(unitId)]:undefined
 return formatResultWithUnit(normalizeNumericDisplay(qty),unitName)
})
const finishedManufactureDate=computed(()=>formatReportDate(finishedBatch.value.finishedManufactureDate??finishedBatch.value.completedAt))
const finishedExpiryDate=computed(()=>formatReportDate(finishedBatch.value.finishedExpiryDate))
const finishedRequestNo=computed(()=>String(reportRequestContext.value?.inspectionRequestNo??'—'))
const finishedSampleNos=computed(()=>{
 const samples=(record.value.summary?.samples??[]) as Row[]
 const nos=[...new Set(samples.map(s=>s.sampleNo).filter(Boolean).map(String))]
 return nos.length?nos.join('、'):'—'
})
const finishedScopeText=computed(()=>{
 if(!finishedReportRows.value.length)return '—'
 const testedCount=finishedReportRows.value.filter(r=>r.conclusion&&r.conclusion!=='NOT_TESTED').length
 const total=finishedReportRows.value.length
 return testedCount===total?`全检（共 ${total} 项）`:`已检 ${testedCount} / 共 ${total} 项`
})
async function loadFinishedReportContext(sequence:number,row:Row){
 reportRequestContext.value=null;reportUnits.value={};reportUsers.value={}
 const summary=(row.summary??null) as Row|null
 if(!summary)return
 const tasks:Promise<void>[]=[]
 let reqRow:Row|null=null
 if(row.inspectionRequestId&&auth.can('qms:finished-request:view')){
  reqRow=await api<Row>({url:`${definitions.requests!.api}/${row.inspectionRequestId}`}).catch(()=>null)
  if(sequence===loadSequence)reportRequestContext.value=reqRow
 }
 const items=(summary.items??[]) as Row[]
 if(auth.can('master:uom:view')){
  const batchUnitIds=[reqRow?.batch?.unitId,reqRow?.batch?.finishedBaseUnitId,row.batch?.unitId,row.batch?.finishedBaseUnitId]
  const unitIds=[...new Set([...items.flatMap(r=>[r.effectiveResult?.resultUnitId,r.standard?.unitId]),...batchUnitIds].filter((v):v is string|number=>v!=null).map(String))]
  for(const id of unitIds){
   tasks.push(api<Row>({url:`/units/${id}`}).then(u=>{if(sequence===loadSequence)reportUnits.value={...reportUnits.value,[id]:String(u.unitName??u.unitCode??'')}}).catch(()=>{}))
  }
 }
 if(auth.can('iam:user:view')){
  const userIds=[...new Set(items.flatMap(r=>[r.effectiveResult?.recordedBy,...(r.effectiveResult?.reviews??[]).map((rv:Row)=>rv.reviewedBy)]).filter((v):v is string|number=>v!=null).map(String))]
  for(const id of userIds){
   tasks.push(api<Row>({url:`/users/${id}`}).then(u=>{if(sequence===loadSequence)reportUsers.value={...reportUsers.value,[id]:String(u.displayName??u.username??'')}}).catch(()=>{}))
  }
 }
 await Promise.all(tasks)
}
const refFields=new Set(['mainBatchId','locationId','unitId'])
function start(key:string){request.clear();action.value=key;form.value={};password.value=''}
let loadSequence=0,loadedSource=''
onBeforeUnmount(()=>{loadSequence++})
async function load(){
 const sequence=++loadSequence,isCreate=create.value,resource=String(route.meta.resource),url=def.value.api+'/'+route.params.id
 request.clear();busy.value=true;linkedInspection.value=null;linkedInspectionError.value=''
 const sourceKey=isCreate?'create:'+resource:url
 if(sourceKey!==loadedSource){record.value={};action.value='';signatureOpen.value=false;password.value='';loadedSource=sourceKey}
 try{
  const row=isCreate?{}:await api<Row>({url})
  if(sequence!==loadSequence)return
  record.value=isCreate?{}:{...row,mainBatchId:row.mainBatchId??row.summary?.mainBatchId??row.sample?.mainBatchId,materialLotId:row.materialLotId??row.summary?.materialLotId,finishedSchemaVersion:row.finishedSchemaVersion??row.summary?.finishedSchemaVersion,productId:row.productId??row.summary?.productId,qcSpecificationVersionId:row.qcSpecificationVersionId??row.summary?.qcSpecificationVersionId}
  if(!isCreate&&resource==='inbound'&&auth.can('qms:finished-request:view')){
   try{
    const list=await api<{items:Row[]}>({url:definitions.requests!.api,params:{mainBatchId:row.mainBatchId,page:0,size:20}})
    if(sequence!==loadSequence)return
    linkedInspection.value=list.items.find(r=>String(r.inboundRequestId)===String(row.id))??null
   }catch{if(sequence===loadSequence)linkedInspectionError.value='关联请验单暂不可读取'}
  }
  if(!isCreate&&resource==='reports'&&row.summary){
   await loadFinishedReportContext(sequence,row)
  }
  if(sequence!==loadSequence)return
  form.value={...(route.query.mainBatchId?{mainBatchId:String(route.query.mainBatchId)}:{}),...(route.query.inboundRequestId?{inboundRequestId:String(route.query.inboundRequestId)}:{})};action.value=''
 }catch(e){if(sequence===loadSequence)await request.failure(e)}finally{if(sequence===loadSequence)busy.value=false}
}
function formSource(location:{fullPath:string;query:Record<string,unknown>}){
 return JSON.stringify([location.fullPath.split(/[?#]/,1)[0],String(location.query.mainBatchId??''),String(location.query.inboundRequestId??'')])
}
function confirmDiscard(){return !command.value||!Object.values(form.value).some(Boolean)||window.confirm('离开将放弃未保存的输入，是否继续？')}
onBeforeRouteLeave(confirmDiscard)
onBeforeRouteUpdate((to,from)=>formSource(to)===formSource(from)||confirmDiscard())
function buildBody(){return create.value&&route.meta.resource==='inbound'?inboundCreateBody(form.value):commandBody(command.value!,form.value,create.value?undefined:source.value.versionNo)}
async function prepare(){try{buildBody();if(signed.value)signatureOpen.value=true;else await save()}catch(e){await request.failure(e)}}
async function save(){busy.value=true;try{const body=buildBody();if(signed.value){if(!password.value)throw Error('请输入签名密码');const objectId=record.value.id+':'+record.value.versionNo;const r=await api<{reauthToken:string}>({url:'/auth/reauth',method:'POST',data:{objectType:signed.value.type,objectId,recordVersion:record.value.versionNo,meaning:signed.value.meaning,credential:password.value}});body.signature={reauthToken:r.reauthToken}}
const url=create.value?def.value.api:action.value==='RECEIVE_SAMPLE'?'/samples/'+sample.value!.id+'/receive':def.value.api+'/'+record.value.id+'/'+def.value.actions[action.value]!.path;const a=action.value,row=await request.mutate<Row>(url,'POST',body,create.value?undefined:source.value.versionNo);form.value={};signatureOpen.value=false;action.value='';if(create.value)await router.replace(def.value.path+'/'+row.id);else if(a==='SAMPLE')await router.push('/finished/sampling/'+row.id);else if(a==='GENERATE_REPORT')await router.push('/finished/reports/'+row.id);else await load()}catch(e){await request.failure(e)}finally{busy.value=false;password.value=''}}
function refField(field:string){return field.endsWith('By')?'userId':field==='inspectionRequestId'?'finishedInspectionRequestId':field}
watch(()=>formSource(route),()=>void load(),{immediate:true})
</script>
<template>
 <main :data-ui-template="create?'T2':'T3'" class="admin-page master-page finished-detail">
  <a-button v-if="!create" class="finished-back" @click="router.push({path:route.meta.resource==='inbound'&&route.query.receivingOnly==='true'?'/finished/receiving':def.path,query:route.query})">← 返回列表</a-button>
  <header class="admin-page-header finished-header">
   <h1 v-if="create">{{'新增'+def.title}}</h1>
   <div v-else class="finished-object">
    <div class="finished-document-icon" aria-hidden="true"><FileTextOutlined/></div>
    <div><div class="finished-heading"><h1>{{create?'新增'+def.title:def.title}}</h1><strong v-if="!create" class="finished-number">{{record[def.number]}}</strong><a-tag v-if="!create" :color="tone(record.status)">{{status[record.status]??'取样已记录'}}</a-tag></div><p>{{create?'填写业务信息，按现有规则提交受控单据':'成品管理 · '+def.title}}</p></div>
   </div>
   <a-space v-if="!create" wrap class="finished-header-actions"><a-button v-for="[key,a] in actions" :key="key" :type="key==='CONFIRM'||key==='APPROVE'?'primary':'default'" :danger="key==='CANCEL'" @click="start(key)">{{a.title}}</a-button><a-button @click="load">刷新</a-button></a-space>
  </header>
  <a-alert v-if="error" :message="error" type="error" show-icon/>
  <a-alert v-if="conflict" message="记录已变化，请刷新后重新核对。" type="warning"/>

  <a-card v-if="!create&&!isFinishedReport&&factGroups.length" title="基本信息" class="form-section finished-facts">
   <div class="finished-fact-groups"><section v-for="group in factGroups" :key="group.title"><h2>{{group.title}}</h2><dl class="finished-fact-list"><template v-for="field in group.fields" :key="field"><dt>{{field==='mainBatchId'&&['requests','sampling','reports'].includes(String(route.meta.resource))?'检验对象':field==='inboundRequestId'?'关联成品入库申请':labels[field]}}</dt><dd><ReadReference v-if="field.endsWith('Id')" :field="refField(field)" :value="record[field]" fallback="暂无可读业务名称" :name="factName(field)"/><span v-else>{{field==='quantity'?businessQty(record[field]):record[field]}}</span></dd></template></dl></section></div>
   <a-space wrap class="finished-source-actions"><a-button v-if="!simpleInspectionDocument&&record.finishedSchemaVersion===2&&record.mainBatchId&&auth.can('wms:inventory:view')" @click="router.push('/finished/inventory/'+record.mainBatchId)">成品库存与质量链</a-button><a-button v-if="!simpleInspectionDocument&&record.materialLotId&&auth.can('wms:inventory:view')" @click="router.push('/wms/material-lots/'+record.materialLotId)">成品批次与库存追溯</a-button><a-button v-if="!simpleInspectionDocument&&record.mainBatchId&&auth.can('qa:batch-review')" @click="router.push('/qa/batches/'+record.mainBatchId+'/review')">QA批审核</a-button><a-button v-if="record.inspectionRequestId&&auth.can('qms:finished-request:view')" @click="router.push('/finished/requests/'+record.inspectionRequestId)">来源成品请验单</a-button></a-space>
  </a-card>
  <section v-if="isFinishedReport" class="form-section mes-report-shell">
   <div class="mes-report-toolbar">
    <div class="mes-report-toolbar-links">
     <a-tag color="green">成品检验报告</a-tag>
     <a-button v-if="record.inspectionRequestId&&auth.can('qms:finished-request:view')" @click="router.push('/finished/requests/'+record.inspectionRequestId)">来源成品请验单</a-button>
     <a-button v-if="record.finishedSchemaVersion===2&&record.mainBatchId&&auth.can('wms:inventory:view')" @click="router.push('/finished/inventory/'+record.mainBatchId)">成品库存与质量链</a-button>
     <a-button v-if="record.mainBatchId&&auth.can('qa:batch-review')" @click="router.push('/qa/batches/'+record.mainBatchId+'/review')">QA批审核</a-button>
    </div>
    <div class="mes-report-toolbar-actions">
     <a-button :aria-pressed="reportPreview" @click="reportPreview=!reportPreview">{{reportPreview?'返回阅读':'查看纸张版式'}}</a-button>
    </div>
   </div>
   <article class="mes-report-document" :class="{'paper-preview':reportPreview}" aria-labelledby="finished-inspection-report-title">
    <header class="mes-report-heading">
     <h2 id="finished-inspection-report-title">成品检验报告书</h2>
     <p v-if="record.organizationName">{{record.organizationName}}</p>
    </header>
    <p class="mes-report-number">报告书编号：{{record.reportNo||'—'}}</p>
    <table class="mes-report-identity" aria-label="报告基本信息">
     <tbody>
      <tr><th scope="row">制剂名称</th><td>{{finishedProductName}}</td><th scope="row">规格</th><td>{{finishedProductSpec}}</td></tr>
      <tr><th scope="row">生产批号</th><td>{{finishedBatchNo}}</td><th scope="row">剂型 / 包装</th><td>{{finishedProductPackaging}}</td></tr>
      <tr><th scope="row">生产车间</th><td>{{finishedWorkshop}}</td><th scope="row">生产批量</th><td>{{finishedBatchQty}}</td></tr>
      <tr><th scope="row">生产日期</th><td>{{finishedManufactureDate}}</td><th scope="row">有效期至</th><td>{{finishedExpiryDate}}</td></tr>
      <tr><th scope="row">成品请验单</th><td><a-button v-if="record.inspectionRequestId&&finishedRequestNo!=='—'&&auth.can('qms:finished-request:view')" type="link" size="small" style="padding:0;height:auto" @click="router.push('/finished/requests/'+record.inspectionRequestId)">{{finishedRequestNo}}</a-button><template v-else>{{finishedRequestNo}}</template></td><th scope="row">样品编号</th><td>{{finishedSampleNos}}</td></tr>
      <tr><th scope="row">取样日期</th><td>{{finishedSamplingDate}}</td><th scope="row">收样日期</th><td>{{finishedSampleDate}}</td></tr>
      <tr><th scope="row">检验项目</th><td>{{finishedScopeText}}</td><th scope="row">报告日期</th><td>{{finishedReportDate}}</td></tr>
      <tr><th scope="row">检验依据</th><td colspan="3">{{finishedReportBasis}}</td></tr>
     </tbody>
    </table>
    <table class="mes-report-results" aria-label="检验项目、标准规定和检验结果">
     <colgroup><col class="mes-report-col-item"/><col class="mes-report-col-standard"/><col class="mes-report-col-result"/></colgroup>
     <thead><tr><th scope="col">检验项目</th><th scope="col">标准规定</th><th scope="col">检验结果</th></tr></thead>
     <tbody v-if="!finishedReportSections.length"><tr><td colspan="3" class="mes-report-empty">暂无报告项目</td></tr></tbody>
     <tbody v-for="(section,sIdx) in finishedReportSections" :key="section.name??`f-ungrouped-${sIdx}`">
      <tr v-if="section.name" class="mes-report-group-heading"><th colspan="3" scope="rowgroup">【{{section.name}}】</th></tr>
      <tr v-for="item in section.items" :key="item.id">
       <th scope="row">{{item.name}}</th>
       <td>{{item.standard}}</td>
       <td>
        <span>{{item.result}}</span>
        <span v-if="item.conclusion==='FAIL'" class="mes-report-item-conclusion is-fail">（不符合规定）</span>
       </td>
      </tr>
     </tbody>
    </table>
    <footer class="mes-report-footer">
     <p class="mes-report-conclusion" :class="{'is-pass':record.overallConclusion==='PASS','is-fail':record.overallConclusion==='FAIL'}">
      <strong>结论：</strong><span class="mes-report-verdict">{{formatReportConclusion(record.overallConclusion)}}</span>
     </p>
     <p class="mes-report-disclaimer">结论来自现有检验报告；成品发货资格仍以QA放行及可用库存为准。</p>
     <div class="mes-report-signers">
      <span>检验者：<span class="mes-report-signer-value">{{finishedAnalystsText}}</span></span>
      <span>复核者：<span class="mes-report-signer-value">{{finishedReviewersText}}</span></span>
     </div>
    </footer>
   </article>
  </section>
  <a-card v-if="linkedInspection" title="关联成品请验草稿 / 请验单" class="form-section"><div class="finished-related-record"><a-button type="link" @click="router.push('/finished/requests/'+linkedInspection.id)">{{linkedInspection.inspectionRequestNo}}</a-button><a-tag :color="tone(linkedInspection.status)">{{status[linkedInspection.status]}}</a-tag></div><p class="finished-help">仓库确认接收后才能提交请验和执行QC。</p></a-card>
  <a-alert v-if="linkedInspectionError" type="warning" :message="linkedInspectionError" class="form-section"/>
  
  <a-card v-if="record.samplingRecords?.length" title="取样记录与样品" class="form-section"><TableOverflowHint><a-table class="finished-evidence-table" table-layout="fixed" :data-source="record.samplingRecords" :columns="[{title:'取样编号',dataIndex:'samplingNo',width:180},{title:'样品',key:'sample',width:175},{title:'位置',dataIndex:'samplingLocation',width:110},{title:'数量',key:'quantity',width:95},{title:'取样时间',key:'time',width:145},{title:'操作',key:'open',width:125,fixed:'right'}]" row-key="id" :pagination="false" :scroll="{x:830}"><template #bodyCell="{column,record:r}"><ReadReference v-if="column.key==='sample'" field="productionSampleId" :value="r.sampleId" :name="r.sample?.sampleNo" fallback="暂无可读样品编号"/><span v-else-if="column.key==='quantity'">{{businessQty(r.quantity)}} <ReadReference field="unitId" :value="r.unitId" fallback="暂无可读单位"/></span><span v-else-if="column.key==='time'">{{displayTime(r.sampledAt)}}</span><a-button v-else-if="column.key==='open'&&auth.can('qms:finished-sampling:view')" type="link" @click="router.push('/finished/sampling/'+r.id)">查看取样与样品</a-button></template></a-table></TableOverflowHint></a-card>
  <a-card v-if="sample" title="生成的成品样品" class="form-section"><dl class="finished-fact-list finished-sample-facts"><dt>样品编号</dt><dd>{{sample.sampleNo}}</dd><dt>样品类型</dt><dd>{{status[sample.sampleType]}}</dd><dt>样品状态</dt><dd><a-tag :color="tone(sample.status)">{{sample.status==='COLLECTED'?'已取样':display(sample.status)}}</a-tag></dd><dt>取样数量</dt><dd>{{businessQty(sample.quantity)}} <ReadReference field="unitId" :value="sample.unitId" fallback="暂无可读单位"/></dd></dl><a-space wrap class="finished-source-actions"><a-button v-if="sample.allowedActions?.includes('RECEIVE')&&auth.can('qms:sample:receive')" @click="start('RECEIVE_SAMPLE')">QC接收样品</a-button><a-button v-if="['RECEIVED','IN_TEST'].includes(sample.status)&&auth.can('qms:test:record')" @click="router.push({path:'/quality/production-tests/create',query:{mainBatchId:sample.mainBatchId,sampleId:sample.id}})">执行成品检验</a-button></a-space></a-card>
  <a-card v-if="record.reports?.length" title="报告历史" class="form-section"><div v-for="r in record.reports" :key="r.id" class="finished-history-row"><a-button v-if="auth.can('qms:finished-report:view')" type="link" @click="router.push('/finished/reports/'+r.id)">{{r.reportNo}}</a-button><span v-else>{{r.reportNo}}</span><a-tag :color="tone(r.status)">{{status[r.status]}}</a-tag><a-tag :color="tone(r.overallConclusion)">{{status[r.overallConclusion]}}</a-tag><time>{{displayTime(r.generatedAt)}}</time></div></a-card>
  <a-card v-if="record.summary&&!isFinishedReport" title="检验项目与结果" class="form-section"><p class="finished-help">由当前请验冻结的质量标准和已有检验结果汇总生成。</p><TableOverflowHint message="左右滚动可查看其余列，单位和判定列固定在右侧。"><a-table class="finished-evidence-table" table-layout="fixed" :data-source="resultItems" :columns="[{title:'检验项目',key:'item',width:180},{title:'标准要求',key:'standard',width:340},{title:'实际结果',key:'result',width:300},{title:'单位',key:'unit',width:110,fixed:'right'},{title:'判定',key:'conclusion',width:120,fixed:'right'}]" :row-key="(r:Row)=>r.standard.specificationItemId" :pagination="false" :scroll="{x:1050}"><template #bodyCell="{column,record:r}"><span v-if="column.key==='item'">{{r.standard.itemName??r.standard.testCode}}</span><span v-else-if="column.key==='standard'">{{inspectionSummaryRows([r.standard])[0]?.standard}}</span><span v-else-if="column.key==='result'">{{r.effectiveResult?.resultNumeric!=null?businessQty(r.effectiveResult.resultNumeric):r.effectiveResult?.resultText??'—'}}</span><ReadReference v-else-if="column.key==='unit'" field="unitId" :value="r.standard.unitId" fallback="暂无可读单位"/><a-tag v-else-if="column.key==='conclusion'" :color="tone(r.conclusion)">{{status[r.conclusion]??'未检验'}}</a-tag></template></a-table></TableOverflowHint></a-card>
  <a-card v-if="record.overallConclusion&&!isFinishedReport" title="检验结论" class="form-section"><div class="finished-conclusion" :class="{'conclusion-pass':record.overallConclusion==='PASS','conclusion-fail':record.overallConclusion==='FAIL'}"><CheckCircleOutlined v-if="record.overallConclusion==='PASS'"/><CloseCircleOutlined v-else-if="record.overallConclusion==='FAIL'"/><InfoCircleOutlined v-else/><div><strong>综合判定：{{status[record.overallConclusion]??record.overallConclusion}}</strong><p>结论来自现有检验报告；成品发货资格仍以QA放行及可用库存为准。</p></div></div></a-card>
  <a-card v-if="route.meta.resource==='reports'" title="复核信息" class="form-section"><section v-for="r in record.reviews" :key="r.id" class="finished-review"><dl class="finished-fact-list"><dt>复核人</dt><dd><ReadReference field="userId" :value="r.reviewedBy" fallback="暂无可读人员名称"/></dd><dt>复核时间</dt><dd>{{displayTime(r.reviewedAt)}}</dd><dt>复核决定</dt><dd>{{r.reviewDecision==='APPROVE'?'批准':status[r.reviewDecision]??r.reviewDecision??'—'}}</dd><dt>复核原因</dt><dd>{{r.reason??'—'}}</dd></dl></section><p v-if="!record.reviews?.length" class="finished-help finished-empty">暂无复核记录</p></a-card>

  <a-card v-if="!create&&flowRecords.length" title="流转记录" class="form-section"><div class="finished-flow"><section v-for="entry in flowRecords" :key="entry.time"><h3>{{entry.title}}</h3><ReadReference field="userId" :value="record[entry.actor]" fallback="暂无可读人员名称"/><time>{{displayTime(record[entry.time])}}</time></section></div></a-card>
  <a-card v-if="!create&&record.reason" title="备注 / 原因" class="form-section"><p class="finished-note">{{record.reason}}</p></a-card>

  <a-card v-if="command" :title="create?undefined:actionTitle" class="form-section finished-command"><form @submit.prevent="prepare">
   <section v-for="group in formGroups" :key="group.title" class="finished-form-group"><h2>{{group.title}}</h2><div class="master-form"><label v-for="field in group.fields" :key="field" :class="{'form-full-row':['reason','samplingMethod'].includes(field)}"><span class="form-field-label">{{labels[field]}} <span class="finished-required">*</span></span><FinishedReferencePicker v-if="field==='inboundRequestId'" v-model="form[field]" :disabled="busy"/><IncomingReferencePicker v-else-if="refFields.has(field)" :field="field" v-model="form[field]" :context="form" :query-filters="field==='mainBatchId'?{status:String(route.meta.resource)==='shipments'?'QA_RELEASED':'PRODUCTION_COMPLETED'}:undefined" :disabled="busy" required :input-label="labels[field]"/><select v-else-if="field==='sampleType'" v-model="form[field]" aria-label="样品类型" class="master-native-input" required><option v-for="s in ['TEST_SAMPLE','RETENTION_SAMPLE','RETEST_SAMPLE','OTHER_APPROVED']" :key="s" :value="s">{{status[s]}}</option></select><textarea v-else-if="['reason','samplingMethod'].includes(field)" v-model="form[field]" class="master-native-input" :aria-label="labels[field]" required maxlength="1000" :disabled="busy"/><input v-else v-model="form[field]" class="master-native-input" :aria-label="labels[field]" required :maxlength="field==='receivingParty'||field==='samplingLocation'?200:80" :disabled="busy"/></label></div></section>
   <section v-if="create&&route.meta.resource==='inbound'&&auth.can('qms:finished-request:create')" class="finished-form-group"><h2>关联成品请验</h2><div class="master-form"><label class="form-full-row"><span class="form-field-label">成品请验</span><span class="finished-checkbox"><input v-model="form.createInspectionDraft" type="checkbox" aria-label="同时生成成品请验草稿" :disabled="busy"/> 同时生成成品请验草稿</span></label><label v-if="form.createInspectionDraft"><span class="form-field-label">成品请验单号 <span class="finished-required">*</span></span><input v-model="form.inspectionRequestNo" class="master-native-input" aria-label="成品请验单号" required maxlength="80" :disabled="busy"/></label><p v-if="form.createInspectionDraft" class="form-full-row finished-help">仅生成关联草稿；仓库确认接收后才能提交请验和执行QC。</p></div></section>
   <div class="finished-actions"><a-button type="primary" html-type="submit" :loading="busy" :disabled="conflict">{{signed?'核对并签名':'提交'}}</a-button><a-button :disabled="busy" @click="create?router.push(def.path):(form={},action='')">取消</a-button></div>
  </form></a-card>
  <details v-if="!create&&(!simpleInspectionDocument||isFinishedReport)" class="finished-metadata"><summary>更多记录与签名信息</summary><div class="finished-evidence-body"><section v-if="record.summary"><h3>原始结果及修订证据</h3><section v-for="r in resultItems" :key="r.standard.specificationItemId"><h4>{{r.standard.itemName??r.standard.testCode}}</h4><p v-for="result in r.originalResults" :key="result.id">结果引用 {{result.id}} · 修订 {{result.revisionNo}} · {{result.resultNumeric??result.resultText}} · {{status[result.resultConclusion]}} · {{displayTime(result.recordedAt)}}</p></section></section><h3>记录元数据</h3><p>记录引用 {{record.id}} · 记录版本 {{record.versionNo}} · 签名引用 {{record.signatureId??'—'}}</p><p v-if="record.generationNo!=null">报告归档代次 {{record.generationNo}}</p><p v-if="record.sourceDigest||record.evidenceDigest">证据摘要 {{record.sourceDigest??record.evidenceDigest}}</p><a-button v-if="record.mainBatchId&&auth.can('trace:view')" type="link" @click="router.push({path:'/trace',query:{mainBatchId:record.mainBatchId}})">完整追溯</a-button></div></details>
  <a-modal v-model:open="signatureOpen" title="电子签名确认" ok-text="签名并提交" :confirm-loading="busy" @ok="save" @cancel="password=''"><p>签名绑定本次业务动作及当前记录版本，请核对原因和原始证据。</p><label><span>签名密码</span><a-input-password v-model:value="password" aria-label="签名密码" autocomplete="current-password"/></label></a-modal>
 </main>
</template>
<style scoped src="../quality/inspectionReportDocument.css"></style>
<style scoped>
.finished-back{margin-bottom:12px}
#app .finished-evidence-table :deep(.ant-table-cell){white-space:normal;overflow-wrap:anywhere}
#app .finished-header{gap:16px;padding:16px 20px}
.finished-object{display:flex;align-items:center;gap:16px;min-width:0}
.finished-document-icon{display:grid;place-items:center;flex-shrink:0;width:52px;height:52px;background:#eaf3ff;color:var(--mes-ui-primary);border-radius:8px;font-size:26px}
.finished-heading{display:flex;align-items:center;flex-wrap:wrap;gap:12px}
#app .finished-heading h1{margin:0}
.finished-number{font-size:20px;overflow-wrap:anywhere;color:var(--mes-ui-text)}
#app .finished-object p{margin:4px 0 0}
.finished-header-actions{flex-shrink:0}
.finished-fact-groups{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:24px}
.finished-fact-groups>section+section{border-left:1px solid var(--mes-ui-border);padding-left:24px}
.finished-detail h2,.finished-detail h3{font-size:14px;line-height:22px;font-weight:600;margin:0 0 12px;color:var(--mes-ui-text)}
.finished-fact-list{display:grid;grid-template-columns:130px minmax(0,1fr);gap:12px 16px;margin:0;font-size:14px;line-height:22px}
.finished-fact-list dt{color:var(--mes-ui-secondary);font-weight:400}
.finished-fact-list dd{margin:0;min-width:0;color:var(--mes-ui-text);overflow-wrap:anywhere;white-space:pre-wrap}
.finished-source-actions{margin-top:20px}
.finished-related-record,.finished-history-row{display:flex;align-items:center;flex-wrap:wrap;gap:8px}
.finished-related-record :deep(.ant-btn),.finished-history-row :deep(.ant-btn){padding-left:0}
.finished-history-row+.finished-history-row{border-top:1px solid var(--mes-ui-border);padding-top:12px;margin-top:12px}
.finished-help{font-size:13px;line-height:20px;color:var(--mes-ui-secondary);margin:0 0 12px}
.finished-related-record+.finished-help{margin:8px 0 0}
.finished-empty{margin:0}
.finished-sample-facts{grid-template-columns:130px minmax(0,1fr) 130px minmax(0,1fr)}
.finished-conclusion{display:flex;gap:16px;align-items:center;padding:16px;border-radius:8px;background:#f7f9fc;color:var(--mes-ui-secondary)}
.finished-conclusion :deep(.anticon){font-size:28px}
.finished-conclusion strong{font-size:16px}
.finished-conclusion p{margin:4px 0 0;font-size:13px;line-height:20px}
.conclusion-pass{background:#f0fbf5;color:var(--mes-ui-success)}
.conclusion-fail{background:#fff2f3;color:var(--mes-ui-danger)}
.finished-review+.finished-review{margin-top:16px;padding-top:16px;border-top:1px solid var(--mes-ui-border)}
.finished-flow{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:16px}
.finished-flow>section{border-left:2px solid var(--mes-ui-border);padding-left:12px;font-size:13px;color:var(--mes-ui-text)}
.finished-flow h3{margin-bottom:4px}
.finished-flow time{display:block;margin-top:4px;color:var(--mes-ui-secondary);font-size:12px}
.finished-note{white-space:pre-wrap;overflow-wrap:anywhere;margin:0;line-height:22px}
.finished-command form{max-width:1100px}
.finished-form-group+.finished-form-group{margin-top:24px;padding-top:20px;border-top:1px solid var(--mes-ui-border)}
#app .finished-detail .master-form{max-width:1100px;gap:16px 24px}
#app .finished-detail .master-form label{grid-template-columns:130px minmax(0,1fr);color:var(--mes-ui-text);align-items:start}
#app .finished-detail .master-form .form-full-row{grid-column:1/-1}
#app .finished-detail .master-form label:has(textarea){align-items:start}
#app .finished-detail .form-field-label{padding-top:6px}
#app .finished-detail textarea{min-height:80px;resize:vertical}
.finished-required{color:var(--mes-ui-danger)}
.finished-checkbox{display:flex;align-items:center;gap:8px;min-height:34px}
.finished-checkbox input{width:16px;height:16px;accent-color:var(--mes-ui-primary)}
.finished-actions{display:flex;justify-content:flex-end;gap:8px;margin-top:24px;padding-top:16px;border-top:1px solid var(--mes-ui-border)}
.finished-metadata{font-size:13px;color:var(--mes-ui-secondary);overflow-wrap:anywhere;margin-top:16px}
.finished-evidence{margin-top:12px;font-size:12px;color:var(--mes-ui-secondary)}
.finished-evidence summary{cursor:pointer}
.finished-evidence-body{padding:16px 20px;background:var(--mes-ui-surface);border:1px solid var(--mes-ui-border);border-radius:8px}
.finished-evidence-body h4{margin:12px 0 8px;font-size:13px}
.finished-evidence-body p{line-height:22px}
@media(max-width:1000px){.finished-header{flex-wrap:wrap}.finished-header-actions{flex-shrink:1}.finished-number{font-size:18px}}
@media(max-width:767px){.finished-fact-groups{grid-template-columns:1fr;gap:20px}.finished-fact-groups>section+section{border-left:0;padding-left:0;border-top:1px solid var(--mes-ui-border);padding-top:16px}.finished-sample-facts{grid-template-columns:100px minmax(0,1fr)}.finished-fact-list{grid-template-columns:100px minmax(0,1fr)}#app .finished-detail .master-form label{grid-template-columns:100px minmax(0,1fr)}.finished-document-icon{width:40px;height:40px;font-size:22px}.finished-object{gap:12px}}
</style>
