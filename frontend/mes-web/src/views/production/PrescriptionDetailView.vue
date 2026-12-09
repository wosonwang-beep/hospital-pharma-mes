<script setup lang="ts">
import {computed,onMounted,onBeforeUnmount,reactive,ref,watch} from 'vue'
import {useRoute,useRouter,onBeforeRouteLeave,onBeforeRouteUpdate} from 'vue-router'
import {api,errorMessage,idempotencyKey,type Page} from '../../api/http'
import {useAuthStore} from '../../stores/auth'
import ProcessLookup from '../process/ProcessLookup.vue'
import type {Package} from '../process/model'
import {blankPrescription,prescriptionStatus,type ProductionPrescription} from './prescriptionModel'
import {productionTime} from './productionPresentation'

const route=useRoute(),router=useRouter(),auth=useAuthStore()
const mode=computed(()=>String(route.meta.mode||'view'))
const create=computed(()=>mode.value==='create')
const edit=computed(()=>mode.value==='edit')
const record=ref<ProductionPrescription|null>(null)
const ready=ref(false)
const hasAction=(action:string)=>record.value?.allowedActions?.includes(action)??false
const canEditRecord=computed(()=>ready.value&&record.value?.status==='DRAFT'&&auth.can('production:prescription:update')&&hasAction('EDIT'))
const editable=computed(()=>ready.value&&(create.value?auth.can('production:prescription:create'):edit.value&&canEditRecord.value))
const canActivate=computed(()=>ready.value&&record.value?.status==='DRAFT'&&auth.can('production:prescription:activate')&&hasAction('ACTIVATE'))
const canDeactivate=computed(()=>ready.value&&record.value?.status==='ACTIVE'&&auth.can('production:prescription:activate')&&hasAction('DEACTIVATE'))
const showControlledOperations=computed(()=>record.value!=null&&((edit.value&&canEditRecord.value)||canActivate.value||canDeactivate.value))
const readOnlyEdit=computed(()=>edit.value&&record.value!=null&&!canEditRecord.value)
const readOnlyMessage=computed(()=>record.value?.status!=='DRAFT'?'当前处方不是草稿，处方内容只读。':!auth.can('production:prescription:update')?'当前账号没有编辑处方内容的权限。':'当前处方暂不允许编辑内容。')
const processes=ref<Package[]>([])
const form=reactive(blankPrescription())
const reason=ref(''),busy=ref(false),error=ref(''),notice=ref(''),processError=ref('')
let ticket=0,alive=true,requestKey='',requestSignature='',savedNavigation=false
const baseline=ref('')
const owner=()=>JSON.stringify([mode.value,String(route.params.id??'')])
const formDirty=computed(()=>ready.value&&JSON.stringify(createBody())!==baseline.value)
function confirmDiscard(){
 if(savedNavigation)return true
 if(busy.value)return false
 return (!formDirty.value&&!reason.value.trim())||window.confirm('离开将放弃未保存输入，是否继续？')
}
onBeforeRouteLeave(confirmDiscard)
onBeforeRouteUpdate((to,from)=>to.path===from.path||confirmDiscard())
function beforeUnload(e:BeforeUnloadEvent){if(busy.value||formDirty.value||reason.value.trim()){e.preventDefault();e.returnValue=''}}
function keyFor(payload:unknown){const signature=JSON.stringify(payload);if(signature!==requestSignature){requestSignature=signature;requestKey=idempotencyKey()}return requestKey}

function back(){void router.push({path:'/production/prescriptions',query:route.query})}
function openEdit(){if(!busy.value&&canEditRecord.value&&record.value)void router.push({path:'/production/prescriptions/'+record.value.id+'/edit',query:route.query})}
function sync(row:ProductionPrescription){
 record.value=row
 Object.assign(form,{
  prescriptionCode:row.prescriptionCode,prescriptionName:row.prescriptionName,productId:row.productId,
  processPackageId:row.processPackageId,batchBasisQty:row.batchBasisQty,unitId:row.unitId,
  items:row.items.map(i=>({...i}))
 })
 baseline.value=JSON.stringify(createBody())
}
async function load(){
 const current=++ticket,id=String(route.params.id??''),creating=create.value
 busy.value=true;ready.value=false;error.value='';notice.value='';processError.value='';reason.value='';record.value=null;processes.value=[]
 Object.assign(form,blankPrescription());baseline.value=JSON.stringify(createBody());requestSignature=''
 try{
  if(!creating){const row=await api<ProductionPrescription>({url:'/production-prescriptions/'+id});if(!alive||current!==ticket)return;sync(row)}
  if(!alive||current!==ticket)return
  ready.value=true
  if(editable.value&&auth.can('process:package:view')){
   try{const page=await api<Page<Package>>({url:'/process-packages',params:{status:'ACTIVE',size:100}});if(alive&&current===ticket)processes.value=page.items.filter(p=>p.currentDefinition?.status==='EFFECTIVE')}
   catch(e){if(alive&&current===ticket)processError.value=errorMessage(e)}
  }
 }catch(e){if(alive&&current===ticket)error.value=errorMessage(e)}
 finally{if(alive&&current===ticket)busy.value=false}
}
function reload(){if(confirmDiscard())void load()}
function addItem(){
 if(!editable.value||busy.value)return
 const lineNo=Math.max(0,...form.items.map(i=>i.lineNo))+1
 form.items.push({lineNo,materialId:'',requiredQty:'',unitId:'',overagePct:null,critical:false})
}
function removeItem(index:number){if(!editable.value||busy.value)return;form.items.splice(index,1);form.items.forEach((x,i)=>x.lineNo=i+1)}
function createBody(){
 return {
  prescriptionCode:form.prescriptionCode,prescriptionName:form.prescriptionName,productId:form.productId,
  processPackageId:form.processPackageId,batchBasisQty:form.batchBasisQty,unitId:form.unitId,
  items:form.items.map(({lineNo,materialId,requiredQty,unitId,overagePct,critical})=>({lineNo,materialId,requiredQty,unitId,overagePct:overagePct||null,critical}))
 }
}
async function save(){
 if(busy.value||!editable.value||!auth.can(create.value?'production:prescription:create':'production:prescription:update'))return
 const current=ticket,scope=owner()
 busy.value=true;error.value='';notice.value=''
 try{
  if(!form.items.length)throw Error('至少维护一条处方物料')
  if(create.value){
   const payload=createBody()
   const created=await api<ProductionPrescription>({url:'/production-prescriptions',method:'POST',headers:{'Idempotency-Key':keyFor(['create',payload])},data:payload})
   if(!alive||current!==ticket||scope!==owner())return
   requestSignature=''
   sync(created)
   savedNavigation=true
   await router.replace({path:'/production/prescriptions/'+created.id+'/edit',query:route.query})
   notice.value='生产处方草稿已创建'
  }else{
   if(!reason.value.trim())throw Error('请填写修改原因')
   const row=record.value!
   const payload={
    versionNo:row.versionNo,reason:reason.value,prescriptionName:form.prescriptionName,
    processPackageId:form.processPackageId,batchBasisQty:form.batchBasisQty,unitId:form.unitId,
    items:createBody().items
   }
   const updated=await api<ProductionPrescription>({url:'/production-prescriptions/'+row.id,method:'PUT',headers:{'Idempotency-Key':keyFor(['update',row.id,payload]),'If-Match':'"'+row.versionNo+'"'},data:payload})
   if(!alive||current!==ticket||scope!==owner())return
   requestSignature='';sync(updated);reason.value='';notice.value='生产处方草稿已保存'
  }
 }catch(e){if(alive&&current===ticket&&scope===owner())error.value=errorMessage(e)}
 finally{savedNavigation=false;if(alive&&current===ticket&&scope===owner())busy.value=false}
}
async function transition(action:'activate'|'deactivate'){
 if(busy.value||!record.value||!auth.can('production:prescription:activate')||!(action==='activate'?canActivate.value:canDeactivate.value))return
 if(formDirty.value){error.value='请先保存处方草稿，再设为在用';return}
 if(!reason.value.trim()){error.value='请填写操作原因';return}
 const current=ticket,scope=owner()
 busy.value=true;error.value='';notice.value=''
 try{
  const row=record.value
  const payload={versionNo:row.versionNo,reason:reason.value}
  const next=await api<ProductionPrescription>({url:'/production-prescriptions/'+row.id+'/'+action,method:'POST',headers:{'Idempotency-Key':keyFor([action,row.id,payload]),'If-Match':'"'+row.versionNo+'"'},data:payload})
  if(!alive||current!==ticket||scope!==owner())return
  requestSignature='';sync(next);reason.value='';notice.value=action==='activate'?'生产处方已设为在用':'生产处方已停用'
  if(action==='activate'){savedNavigation=true;await router.replace({path:'/production/prescriptions/'+next.id,query:route.query})}
 }catch(e){if(alive&&current===ticket&&scope===owner())error.value=errorMessage(e)}
 finally{savedNavigation=false;if(alive&&current===ticket&&scope===owner())busy.value=false}
}
const selectedProcess=computed(()=>processes.value.find(p=>p.id===form.processPackageId))
const processOptions=computed(()=>{const options=processes.value.map(p=>({value:p.id,label:p.packageCode}));if(record.value&&!options.some(p=>p.value===record.value!.processPackageId))options.push({value:record.value.processPackageId,label:record.value.processCode});return options})
watch(owner,()=>{void load()},{immediate:true})
onMounted(()=>window.addEventListener('beforeunload',beforeUnload))
onBeforeUnmount(()=>{alive=false;ticket++;window.removeEventListener('beforeunload',beforeUnload)})
</script>

<template>
<main :data-ui-template="editable?'T2':'T3'" class="admin-page master-page prescription-detail">
 <header class="admin-page-header">
  <div>
   <a-button v-if="!create&&!edit" type="link" :disabled="busy" @click="back">← 返回生产处方</a-button>
   <h1>{{create?'新建生产处方':edit&&!readOnlyEdit?'编辑生产处方':'生产处方详情'}}</h1>
   <p v-if="record&&!edit">{{record.prescriptionCode}} · {{record.productName}} · {{prescriptionStatus[record.status]}}</p>
  </div>
  <a-space v-if="!editable" wrap>
   <a-button v-if="canEditRecord" :disabled="busy" @click="openEdit">编辑</a-button>
   <a-button :disabled="busy" @click="back">关闭</a-button>
  </a-space>
 </header>
 <a-alert v-if="error" type="error" :message="error" show-icon><template v-if="!create" #action><a-button :disabled="busy" @click="reload">重新读取处方</a-button></template></a-alert>
 <a-alert v-if="notice" type="success" :message="notice" show-icon/>
 <a-alert v-if="processError" type="warning" :message="processError" show-icon/>
 <a-alert v-if="readOnlyEdit" type="info" :message="readOnlyMessage" show-icon/>
 <a-spin v-if="busy&&!ready" tip="正在读取生产处方"/>

 <a-card title="处方基本信息" class="form-section">
  <div class="prescription-form">
   <label><span class="form-field-label">处方编码</span><a-input v-model:value="form.prescriptionCode" :disabled="!create||!editable||busy" :maxlength="64"/></label>
   <label><span class="form-field-label">处方名称</span><a-input v-model:value="form.prescriptionName" :disabled="!editable||busy" :maxlength="200"/></label>
   <label><span class="form-field-label">产品</span><ProcessLookup v-model="form.productId" resource="products" label="产品" :disabled="!create||!editable||busy"/></label>
   <label><span class="form-field-label">生产工艺</span><a-select v-model:value="form.processPackageId" :disabled="!editable||busy" show-search option-filter-prop="label" :options="processOptions"/></label>
   <label><span class="form-field-label">标准批量</span><a-input v-model:value="form.batchBasisQty" :disabled="!editable||busy" inputmode="decimal"/></label>
   <label><span class="form-field-label">批量单位</span><ProcessLookup v-model="form.unitId" resource="units" label="批量单位" :disabled="!editable||busy"/></label>
   <label v-if="record"><span class="form-field-label">状态</span><a-tag :color="record.status==='ACTIVE'?'green':record.status==='DRAFT'?'orange':'default'">{{prescriptionStatus[record.status]}}</a-tag></label>
   <label v-if="record?.effectiveFrom"><span class="form-field-label">生效时间</span><span class="read-value">{{productionTime(record.effectiveFrom)}}</span></label>
  </div>
 </a-card>

 <a-card title="配料明细" class="form-section">
  <template #extra><a-button v-if="editable" type="primary" :disabled="busy" @click="addItem">＋ 添加原辅料</a-button></template>
  <div class="table-scroll">
   <table class="prescription-table" :class="{'is-editable':editable}">
    <colgroup>
     <col class="col-sequence"/><col class="col-material"/><col class="col-quantity"/><col class="col-unit"/><col class="col-overage"/><col class="col-critical"/><col v-if="editable" class="col-actions"/>
    </colgroup>
    <thead><tr><th>序号</th><th>原辅料</th><th>标准用量</th><th>单位</th><th>超量 %</th><th>关键物料</th><th v-if="editable">操作</th></tr></thead>
    <tbody>
     <tr v-for="(item,index) in form.items" :key="item.id??item.lineNo">
      <td>{{item.lineNo}}</td>
      <td><ProcessLookup v-model="item.materialId" resource="materials" :label="'物料 '+item.lineNo" :disabled="!editable||busy"/></td>
      <td><a-input v-model:value="item.requiredQty" :aria-label="'物料 '+item.lineNo+' 标准用量'" :disabled="!editable||busy" inputmode="decimal"/></td>
      <td><ProcessLookup v-model="item.unitId" resource="units" :label="'物料单位 '+item.lineNo" :disabled="!editable||busy"/></td>
      <td><a-input v-model:value="item.overagePct" :aria-label="'物料 '+item.lineNo+' 超量百分比'" :disabled="!editable||busy" inputmode="decimal" placeholder="0"/></td>
      <td><a-checkbox v-model:checked="item.critical" :aria-label="'物料 '+item.lineNo+' 关键物料'" :disabled="!editable||busy"/></td>
      <td v-if="editable"><a-button danger type="link" :aria-label="'移除物料 '+item.lineNo" :disabled="busy" @click="removeItem(index)">移除</a-button></td>
     </tr>
    </tbody>
   </table>
  </div>
  <a-empty v-if="!form.items.length" description="尚未维护配料明细"/>
 </a-card>

 <a-card v-if="showControlledOperations" title="受控操作" class="form-section">
  <div class="prescription-actions">
   <label><span class="form-field-label">操作原因</span><a-input v-model:value="reason" :disabled="busy" :maxlength="1000" placeholder="请输入修改、启用或停用原因"/></label>
   <a-space>
    <a-button v-if="canActivate" type="primary" :loading="busy" @click="transition('activate')">设为在用</a-button>
    <a-button v-if="canDeactivate" danger :loading="busy" @click="transition('deactivate')">停用处方</a-button>
   </a-space>
  </div>
 </a-card>

 <a-alert v-if="selectedProcess" type="info" show-icon :message="'当前处方采用生产工艺：'+selectedProcess.packageCode+'。工序和工序表单由生产工艺统一维护。'"/>
 <footer v-if="editable" class="t2-form-actions prescription-footer"><a-button type="primary" :loading="busy" @click="save">保存草稿</a-button><a-button :disabled="busy" @click="back">取消</a-button></footer>
</main>
</template>

<style scoped>
.prescription-detail{min-width:0}
.prescription-form{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px 26px}
.prescription-form label,.prescription-actions label{display:flex;align-items:center;gap:10px;min-width:0}
.prescription-form label>span:first-child,.prescription-actions label>span:first-child{flex:0 0 100px;color:var(--mes-ui-secondary);font-size:13px;white-space:nowrap}
.prescription-form :deep(.ant-input),.prescription-form :deep(.ant-select),.prescription-form :deep(.process-lookup),.prescription-actions :deep(.ant-input){flex:1;min-width:0}
.read-value{color:var(--mes-ui-text)}
.prescription-table{width:100%;border-collapse:collapse;min-width:980px;table-layout:fixed}
.prescription-table .col-sequence{width:56px}
.prescription-table .col-material{width:250px}
.prescription-table .col-quantity{width:180px}
.prescription-table .col-unit{width:160px}
.prescription-table .col-overage{width:130px}
.prescription-table .col-critical{width:100px}
.prescription-table .col-actions{width:72px}
.prescription-table th,.prescription-table td{border-bottom:1px solid var(--mes-ui-border);padding:10px 8px;text-align:left}
.prescription-table th{background:#f7f9fc;font-weight:600;font-size:13px}
.prescription-table td{font-size:13px}
.prescription-table.is-editable th:last-child,.prescription-table.is-editable td:last-child{position:sticky;right:0;z-index:1;background:var(--mes-ui-surface,#fff)}
.prescription-table.is-editable th:last-child{background:#f7f9fc}
.prescription-table :deep(.ant-input),.prescription-table :deep(.ant-select),.prescription-table :deep(.process-lookup){width:100%;min-width:0}
.prescription-actions{display:flex;justify-content:space-between;gap:16px;align-items:center}
.prescription-actions label{flex:1}
@media(max-width:800px){.prescription-form{grid-template-columns:1fr}.prescription-actions{align-items:stretch;flex-direction:column}}
</style>
