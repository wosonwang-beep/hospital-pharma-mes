<script setup lang="ts">
import {computed,onBeforeUnmount,ref,watch} from 'vue'
import {useRoute,useRouter} from 'vue-router'
import {api,type Page} from '../../api/http'
import {useControlledRequest} from '../../api/controlled'
import BatchPrintButton from '../../components/printing/BatchPrintButton.vue'
import {useAuthStore} from '../../stores/auth'
import {resources,label,display,operations,schemas} from './incomingModel'
import {detailDisplay} from './incomingDetailModel'
import IncomingReferencePicker from './IncomingReferencePicker.vue'
import ProductionSampleControls from './ProductionSampleControls.vue'
import ReadReference from '../master/ReadReference.vue'
import {samplingPrintVisible} from './incomingPrintPolicy'
const selectedKeys=ref<string[]>([]),selectionFilter=ref('')
const rowSelection=computed(()=>({selectedRowKeys:selectedKeys.value,preserveSelectedRowKeys:true,onChange:(keys:(string|number)[])=>selectedKeys.value=keys.map(String)}))
const route=useRoute(),router=useRouter(),auth=useAuthStore(),request=useControlledRequest(),{error,busy}=request
const resource=computed(()=>String(route.meta.resource)),def=computed(()=>resources[resource.value]!),base=computed(()=>resource.value==='deviations'?'/deviations':resource.value==='samples'&&scope.value==='PRODUCTION'?'/samples':`/quality/${resource.value}`)
const scope=ref(String(route.query.scope??'INCOMING_MATERIAL')),sampleCreate=ref(false),mainBatchId=ref(String(route.query.mainBatchId??''))
const title=computed(()=>resource.value==='deviations'?(scope.value==='PRODUCTION'?'生产质量调查':'质量调查（来料）'):def.value.title)
const samplingPrint=computed(()=>samplingPrintVisible(resource.value,permission=>auth.can(permission)))
const selectableForPrint=computed(()=>resource.value==='inspection-reports'||samplingPrint.value)
const keyword=ref(''),status=ref(''),materialLotId=ref(''),page=ref(1),rows=ref<Record<string,unknown>[]>([]),total=ref(0)
const statusSchema:Record<string,string>={'inspection-requests':'InspectionRequest','sampling-tasks':'SamplingTask',samples:'Sample','inspection-tasks':'InspectionTask','inspection-reports':'InspectionReport',deviations:'Deviation'}
const states=computed(()=>resource.value==='samples'&&scope.value==='PRODUCTION'?['CREATED','COLLECTED','RECEIVED','IN_TEST','TEST_COMPLETED']:schemas[statusSchema[resource.value]??'']?.properties?.status?.enum??[])
async function changePage(p:{current?:number}){page.value=p.current??1;await search()}
function referenceField(key:string){return ['assignedTo','performedBy','approvedBy','reviewedBy','createdBy','updatedBy'].includes(key)?'userId':key}
function isReference(key:string){return ['materialLotId','mainBatchId','qcSpecificationVersionId','inspectionRequestId','sampleId','unitId','assignedTo','performedBy','approvedBy','reviewedBy'].includes(key)}
function businessNumber(value:unknown){const raw=display(value);return raw.length>26?raw.slice(0,14)+'…'+raw.slice(-6):raw}
function displayInvestigationCode(value:unknown){const full=display(value);return full.length>30?`${full.slice(0,18)}…${full.slice(-6)}`:full}
function displayDateTime(value:unknown){if(!value)return '—';const d=new Date(String(value));if(Number.isNaN(d.getTime()))return display(value);return new Intl.DateTimeFormat('zh-CN',{timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false}).format(d)}
async function search(){const filter=JSON.stringify([resource.value,keyword.value,status.value,materialLotId.value,mainBatchId.value,scope.value]);if(selectionFilter.value!==filter){selectedKeys.value=[];selectionFilter.value=filter;}await router.replace({query:{...(['samples','deviations'].includes(resource.value)?{scope:scope.value}:{}),...(keyword.value?{keyword:keyword.value}:{}),...(status.value?{status:status.value}:{}),...(materialLotId.value?{materialLotId:materialLotId.value}:{}),...(mainBatchId.value?{mainBatchId:mainBatchId.value}:{}),page:String(page.value)}});await load()}
const colWidth=(key:string)=>{
 if(key==='deviationNo')return 176
 if(key==='samplingTaskNo'||key==='reportNo'||key==='requestNo'||key==='sampleNo')return 146
 if(key==='inspectionRequestId')return 150
 if(key==='materialLotId'||key==='mainBatchId')return resource.value==='sampling-tasks'?148:170
 if(key==='qcSpecificationVersionId')return 185
 if(key.endsWith('At'))return 140
 if(key==='assignedTo'||key==='investigationKind')return 106
 if(key==='decisionCode')return 96
 if(key==='plannedSamplingQuantity')return 88
 if(key==='investigationScope'||key==='overallResult'||key==='requestType')return 84
 if(key==='status'||key==='priority'||key==='severity')return 78
 return 110
}
const columns=computed(()=>[...def.value.columns.map(k=>scope.value==='PRODUCTION'&&k==='materialLotId'?'mainBatchId':k).map(key=>({title:resource.value==='deviations'&&key==='deviationNo'?'调查编号':resource.value==='inspection-requests'&&key==='materialLotId'?'检验对象':key==='plannedSamplingQuantity'?'计划取样量':label(key),key,dataIndex:key,width:colWidth(key)})),{title:'操作',key:'actions',width:68,fixed:'right' as const}])
const tableScrollX=computed(()=>columns.value.reduce((sum,col)=>sum+Number(col.width??110),0)+(selectableForPrint.value?40:0))
const canCreate=computed(()=>scope.value==='PRODUCTION'&&resource.value==='samples'?auth.can('qms:sample:create'):operations.some(o=>o.path===base.value&&o.method==='POST'&&auth.can(o.permission)))
let loadSeq=0
onBeforeUnmount(()=>{++loadSeq})
async function load(){const seq=++loadSeq;const filter=JSON.stringify([resource.value,keyword.value,status.value,materialLotId.value,mainBatchId.value,scope.value]);if(selectionFilter.value!==filter){selectedKeys.value=[];selectionFilter.value=filter;}busy.value=true;request.clear();try{const data=await api<Page<Record<string,unknown>>>({url:base.value,params:{page:page.value-1,size:20,keyword:keyword.value||undefined,status:status.value||undefined,materialLotId:scope.value==='PRODUCTION'?undefined:materialLotId.value||undefined,...(['samples','deviations'].includes(resource.value)?{investigationScope:scope.value,...(scope.value==='PRODUCTION'?{mainBatchId:mainBatchId.value||undefined}:{})}:{})}});if(seq!==loadSeq)return;rows.value=data.items;total.value=data.total}catch(e){if(seq===loadSeq)await request.failure(e)}finally{if(seq===loadSeq)busy.value=false}}
watch(resource,()=>{selectedKeys.value=[];scope.value=String(route.query.scope??'INCOMING_MATERIAL');mainBatchId.value=String(route.query.mainBatchId??'');page.value=Math.max(1,Number(route.query.page??1));keyword.value=String(route.query.keyword??'');status.value=String(route.query.status??'');materialLotId.value=String(route.query.materialLotId??'');void load()},{immediate:true})
</script>
<!-- UI Template: T1 Query/List; Phase 2A inspection request pilot only. -->
<template><main data-ui-template="T1" class="admin-page master-page t1-query-list" ><header class="admin-page-header"><div><h1>{{title}}</h1></div><a-button v-if="canCreate" type="primary" @click="resource==='samples'&&scope==='PRODUCTION'?sampleCreate=true:router.push({path:`${base}/create`,query:{...route.query,scope}})">新增{{title}}</a-button></header>
 <a-alert v-if="error" type="error" :message="error" show-icon/>
 <a-card title="查询条件" class="query-card"><form class="query-form" @submit.prevent="page=1;search()"><label v-if="['samples','deviations'].includes(resource)"><span class="form-field-label">质量范围</span><a-select show-search option-filter-prop="children" v-model:value="scope" class="master-select-control" aria-label="质量范围" @change="page=1;search()"><a-select-option value="INCOMING_MATERIAL">来料质量</a-select-option><a-select-option value="PRODUCTION">生产质量</a-select-option></a-select></label><label><span class="form-field-label">关键字</span><input v-model="keyword" class="master-native-input" aria-label="关键字"/></label><label><span class="form-field-label">状态</span><a-select show-search option-filter-prop="children" v-model:value="status" class="master-select-control" aria-label="状态"><a-select-option value="">全部状态</a-select-option><a-select-option v-for="state in states" :key="String(state)" :value="String(state)">{{display(state)}}</a-select-option></a-select></label><label v-if="scope==='PRODUCTION'"><span class="form-field-label">检验对象</span><IncomingReferencePicker field="mainBatchId" v-model="mainBatchId" input-label="检验对象" :context="{}"/></label><label v-else><span class="form-field-label">检验对象</span><IncomingReferencePicker field="materialLotId" v-model="materialLotId" input-label="检验对象" :context="{investigationScope:scope}"/></label><a-space><a-button type="primary" html-type="submit" :loading="busy">查询</a-button><a-button @click="keyword='';status='';materialLotId='';mainBatchId='';page=1;search()">重置</a-button></a-space></form></a-card>
 <ProductionSampleControls v-if="sampleCreate" :record="{}" create @saved="sampleCreate=false;load()" @cancel="sampleCreate=false"/><a-card title="数据列表" class="result-card"><div class="master-toolbar"><span>共 {{total}} 条记录</span><BatchPrintButton v-if="resource==='inspection-reports'" business-type="INSPECTION_REPORT" :record-ids="selectedKeys"/><BatchPrintButton v-if="samplingPrint" business-type="SAMPLING_RECORD" :record-ids="selectedKeys"/></div><a-table table-layout="fixed" :row-selection="selectableForPrint?rowSelection:undefined" :columns="columns" :data-source="rows" row-key="id" :loading="busy" :scroll="{x:tableScrollX}" :pagination="false" @change="changePage"><template #bodyCell="{column,record}"><a-button v-if="column.key==='actions'" type="link" @click="router.push({path:`${resource==='samples'?'/quality/samples':base}/${record.id}`,query:{...route.query,scope}})">查看</a-button><strong v-else-if="resource==='inspection-requests'&&column.key==='requestNo'" class="t1-business-id" :title="String(record[column.key]??'')">{{businessNumber(record[column.key])}}</strong><span v-else-if="resource==='deviations'&&column.key==='deviationNo'" class="investigation-number" :title="String(record.deviationNo??'')">{{displayInvestigationCode(record.deviationNo)}}</span><span v-else-if="['sampleNo','samplingTaskNo','reportNo'].includes(String(column.key))" :title="String(record[column.key]??'')">{{businessNumber(record[column.key])}}</span><ReadReference v-else-if="isReference(String(column.key))" :field="referenceField(String(column.key))" :value="record[column.key]" fallback="无权限查看"/><span v-else-if="String(column.key).endsWith('At')">{{displayDateTime(record[column.key])}}</span><span v-else-if="['plannedSamplingQuantity','quantity'].includes(String(column.key))">{{detailDisplay(String(column.key),record[column.key])}}</span><span v-else>{{display(record[column.key])}}</span></template></a-table><div class="table-footer"><span>第 {{page}} 页</span><a-pagination :current="page" :total="total" :page-size="20" :show-size-changer="false" @change="(p:number)=>changePage({current:p})"/></div></a-card>
</main></template>

<style scoped>.investigation-number,.t1-business-id{display:inline-block;max-width:100%;overflow:hidden;text-overflow:ellipsis;vertical-align:middle;font-variant-numeric:tabular-nums;white-space:nowrap;font-weight:600;color:var(--mes-ui-text)}.result-card :deep(.ant-table-cell){padding:10px 8px;white-space:normal;overflow-wrap:anywhere;word-break:break-word}.result-card :deep(.ant-table-cell-fix-right){white-space:nowrap}@media(min-width:1024px){.incoming-query{grid-template-columns:repeat(3,minmax(0,1fr))}}</style>
