<script setup lang="ts">
import {computed,reactive,ref} from 'vue'
import {resolve,scalarType,initial,label,display,referenceFields,type Schema,type IncomingRow} from './incomingModel'
import IncomingReferencePicker from './IncomingReferencePicker.vue'
import ReadReference from '../master/ReadReference.vue'
import BalanceExpressionEditor from './BalanceExpressionEditor.vue'
import type {Expression} from './productionQualityModel'

const props=withDefaults(defineProps<{schema:Schema;modelValue:Record<string,unknown>;disabled?:boolean;prefix?:string;context?:IncomingRow;lockedFields?:string[]}>(),{prefix:'',context:()=>({}),lockedFields:()=>[]})
const emit=defineEmits<{ 'update:modelValue':[Record<string,unknown>] }>()

const fields=computed(()=>Object.entries(resolve(props.schema).properties??{}).filter(([key])=>key!=='reauthToken'&&!(key==='dslVersion'&&resolve(resolve(props.schema).properties![key]!).enum?.length===1)&&!(key==='materialLotId'&&props.modelValue.eventType==='OUTPUT')))
const inspectionRequestObjectField=computed(()=>!!resolve(props.schema).properties?.requestedPackageCount&&!!resolve(props.schema).properties?.materialLotId&&!!resolve(props.schema).properties?.qcSpecificationVersionId)

function set(key:string,value:unknown){
  const next={...props.modelValue,[key]:value}
  if(key==='eventType'&&value==='OUTPUT')delete next.materialLotId
  if(key==='mainBatchId'&&value!==props.modelValue.mainBatchId){next.qcSpecificationVersionId='';next.productId=''}
  if(key==='formulaItemId'&&value!==props.modelValue.formulaItemId)next.materialLotId=''
  if(key==='prescriptionId'&&value!==props.modelValue.prescriptionId)next.ebrTemplateVersionId=''
  emit('update:modelValue',next)
}
function selectedReference(key:string,row:IncomingRow){
  if(key==='mainBatchId'&&resolve(props.schema).properties?.qcSpecificationVersionId)emit('update:modelValue',{...props.modelValue,mainBatchId:String(row.id),productId:String(row.productId??''),qcSpecificationVersionId:''})
  if(key==='sampleId'&&props.context.investigationScope==='PRODUCTION')emit('update:modelValue',{...props.modelValue,sampleId:String(row.id),specificationItemId:''})
  if(key==='inspectionRequestId'){const items=(row.items??[]) as IncomingRow[];emit('update:modelValue',{...props.modelValue,inspectionRequestId:String(row.id),...(items.length===1?{inspectionRequestItemId:items[0]!.id}:{})})}
  if(key==='materialLotId'){emit('update:modelValue',{...props.modelValue,materialLotId:String(row.id),qcSpecificationVersionId:'',approvedInvestigationId:''})}
}
function jsonText(v:unknown){return typeof v==='string'?v:JSON.stringify(v??{},null,2)}
function values(key:string):unknown[]{return Array.isArray(props.modelValue[key])?props.modelValue[key] as unknown[]:[]}
function text(event:Event){return (event.target as HTMLInputElement).value}
function required(key:string){return resolve(props.schema).required?.includes(key)}

/* Centered modal editor for nested array items (MES_QUALITY_T2_CHILD_MODAL_20261208_APPROVED) */
const arrayModal=reactive<{open:boolean;key:string;raw:Schema|null;index:number;draft:unknown;error:string}>({open:false,key:'',raw:null,index:-1,draft:null,error:''})
const removeModal=reactive<{open:boolean;key:string;index:number}>({open:false,key:'',index:-1})

function itemSchema(raw:Schema):Schema{return resolve(resolve(raw).items??{})}
function itemIsObject(raw:Schema):boolean{return scalarType(itemSchema(raw))==='object'&&!!itemSchema(raw).properties}
function summaryKeys(raw:Schema):string[]{
  const propsObj=itemSchema(raw).properties??{}
  return Object.entries(propsObj)
    .filter(([k,s])=>k!=='reauthToken'&&!(k==='dslVersion'&&resolve(s).enum?.length===1))
    .map(([k])=>k)
    .slice(0,5)
}
function summaryValue(row:unknown,colKey:string):string{
  if(!row||typeof row!=='object')return display(row)
  const v=(row as Record<string,unknown>)[colKey]
  if(v===null||v===undefined||v==='')return '—'
  if(typeof v==='object')return JSON.stringify(v)
  return display(v)
}
function cloneValue<T>(v:T):T{return JSON.parse(JSON.stringify(v))}
function openArrayCreate(key:string,raw:Schema){
  arrayModal.key=key
  arrayModal.raw=raw
  arrayModal.index=-1
  arrayModal.draft=cloneValue(initial(resolve(raw).items!))
  arrayModal.error=''
  arrayModal.open=true
}
function openArrayEdit(key:string,raw:Schema,index:number){
  const list=values(key)
  arrayModal.key=key
  arrayModal.raw=raw
  arrayModal.index=index
  arrayModal.draft=cloneValue(list[index])
  arrayModal.error=''
  arrayModal.open=true
}
function validateArrayDraft():string{
  if(!arrayModal.raw)return ''
  const schema=itemSchema(arrayModal.raw)
  if(itemIsObject(arrayModal.raw)){
    const obj=(arrayModal.draft??{}) as Record<string,unknown>
    for(const reqKey of schema.required??[]){
      if(reqKey==='dslVersion'&&resolve(schema.properties?.[reqKey]??{}).enum?.length===1)continue
      const v=obj[reqKey]
      if(v===undefined||v===null||v===''||(Array.isArray(v)&&v.length===0))return `请填写「${label(reqKey)}」`
    }
  }else if(arrayModal.draft===undefined||arrayModal.draft===null||String(arrayModal.draft).trim()===''){
    return `请填写「${label(arrayModal.key)}」`
  }
  return ''
}
function confirmArrayModal(){
  const err=validateArrayDraft()
  if(err){arrayModal.error=err;return}
  const list=[...values(arrayModal.key)]
  const committed=cloneValue(arrayModal.draft)
  if(arrayModal.index<0)list.push(committed)
  else list[arrayModal.index]=committed
  set(arrayModal.key,list)
  arrayModal.open=false
}
function askRemoveArray(key:string,index:number){
  removeModal.key=key
  removeModal.index=index
  removeModal.open=true
}
function confirmRemoveArray(){
  if(removeModal.index>=0){
    set(removeModal.key,values(removeModal.key).filter((_,i)=>i!==removeModal.index))
  }
  removeModal.open=false
}
const modalTitle=computed(()=>`${arrayModal.index<0?'新增':'编辑'}${label(arrayModal.key)}`)
</script>
<template><div class="master-form incoming-form">
 <template v-for="[key,raw] in fields" :key="key">
 <label v-if="key==='qcSpecificationVersionId'&&resolve(schema).properties?.mainBatchId"><span class="form-field-label">产品</span><ReadReference field="productId" :value="modelValue.productId??context.productId"/></label>

 <section v-if="scalarType(raw)==='array'" class="form-full-row array-child-card" :aria-label="label(key)">
  <div class="array-child-head">
   <strong>{{label(key)}}（{{values(key).length}} 条）</strong>
   <a-button v-if="!disabled&&!lockedFields.includes(key)" type="primary" size="small" @click="openArrayCreate(key,raw)">＋ 新增{{label(key)}}</a-button>
  </div>
  <div class="array-table-wrap">
   <table class="array-summary-table">
    <thead>
     <tr>
      <th scope="col" class="col-idx">#</th>
      <template v-if="itemIsObject(raw)">
       <th v-for="colKey in summaryKeys(raw)" :key="colKey" scope="col">{{label(colKey)}}</th>
      </template>
      <th v-else scope="col">{{label(key)}}</th>
      <th scope="col" class="col-ops">操作</th>
     </tr>
    </thead>
    <tbody>
     <tr v-for="(row,index) in values(key)" :key="index">
      <td class="col-idx">{{index+1}}</td>
      <template v-if="itemIsObject(raw)">
       <td v-for="colKey in summaryKeys(raw)" :key="colKey">
        <ReadReference v-if="referenceFields.has(colKey)&&(row as Record<string,unknown>)?.[colKey]" :field="colKey" :value="(row as Record<string,unknown>)[colKey]"/>
        <span v-else>{{summaryValue(row,colKey)}}</span>
       </td>
      </template>
      <td v-else>
       <ReadReference v-if="referenceFields.has(key)&&row" :field="key" :value="row"/>
       <span v-else>{{display(row)}}</span>
      </td>
      <td class="col-ops">
       <a-button type="link" size="small" :disabled="disabled||lockedFields.includes(key)" @click="openArrayEdit(key,raw,index)">编辑</a-button>
       <a-button type="link" size="small" danger :disabled="disabled||lockedFields.includes(key)" @click="askRemoveArray(key,index)">移除</a-button>
      </td>
     </tr>
     <tr v-if="!values(key).length">
      <td :colspan="(itemIsObject(raw)?summaryKeys(raw).length:1)+2" class="array-empty">暂无{{label(key)}}，请点击「新增{{label(key)}}」在居中弹窗中录入</td>
     </tr>
    </tbody>
   </table>
  </div>
 </section>

 <fieldset v-else-if="raw.$ref?.endsWith('/BalanceExpression')" class="form-full-row"><legend>{{label(key)}}</legend><BalanceExpressionEditor :model-value="modelValue[key] as Expression" :disabled="disabled" @update:model-value="set(key,$event)"/></fieldset>
 <fieldset v-else-if="scalarType(raw)==='object'&&resolve(raw).properties" class="form-full-row"><legend>{{label(key)}}</legend><IncomingFormFields :schema="raw" :model-value="(modelValue[key]??{}) as Record<string,unknown>" :disabled="disabled" :context="{...context,...modelValue}" :locked-fields="lockedFields" @update:model-value="v=>set(key,v)"/></fieldset>
 <label v-else :class="{'form-full-row':(resolve(raw).maxLength??0)>250||scalarType(raw)==='object'}"><span class="form-field-label">{{inspectionRequestObjectField&&key==='materialLotId'?'检验对象':label(key)}}<span v-if="required(key)" aria-hidden="true"> *</span></span>
  <IncomingReferencePicker v-if="referenceFields.has(key)" :field="key" :model-value="modelValue[key]" :context="{...context,...modelValue}" :input-label="inspectionRequestObjectField&&key==='materialLotId'?'检验对象':undefined" :query-filters="key==='mainBatchId'&&resolve(schema).properties?.balanceRules?{status:'DRAFT',productionSchemaVersion:2}:key==='materialLotId'&&(context.materialId||Array.isArray(context.materialIds))?{materialId:context.materialId?String(context.materialId):undefined,materialIds:Array.isArray(context.materialIds)?context.materialIds.map(String):undefined}:undefined" :required="required(key)" :disabled="disabled||lockedFields.includes(key)" @update:model-value="v=>set(key,v)" @select="r=>selectedReference(key,r)"/>
  <select v-else-if="resolve(raw).enum" :value="modelValue[key]??''" class="master-native-input" :aria-label="label(key)" :name="prefix+key" :disabled="disabled||resolve(raw).enum?.length===1||lockedFields.includes(key)" :required="required(key)" @change="set(key,text($event))"><option value="">请选择</option><option v-for="option in resolve(raw).enum" :key="String(option)" :value="String(option)">{{display(option)}}</option></select>
  <input v-else-if="scalarType(raw)==='boolean'" :checked="modelValue[key]===true" type="checkbox" :aria-label="label(key)" :name="prefix+key" :disabled="disabled" @change="set(key,($event.target as HTMLInputElement).checked)"/>
  <textarea v-else-if="(resolve(raw).maxLength??0)>250||scalarType(raw)==='object'" :value="scalarType(raw)==='object'?jsonText(modelValue[key]):modelValue[key] as string" class="master-native-input" :aria-label="label(key)" :name="prefix+key" :disabled="disabled" :maxlength="resolve(raw).maxLength" :required="required(key)" @input="set(key,text($event))"/>
  <input v-else :value="modelValue[key]" :type="resolve(raw).format==='date'?'date':resolve(raw).format==='date-time'?'datetime-local':scalarType(raw)==='integer'?'number':'text'" class="master-native-input" :aria-label="label(key)" :name="prefix+key" :disabled="disabled" :min="resolve(raw).minimum" :max="resolve(raw).maximum" :maxlength="resolve(raw).maxLength" :required="required(key)" @input="set(key,text($event))"/>
 </label>
 </template>

 <a-modal :open="arrayModal.open" centered :width="720" :mask-closable="false" :title="modalTitle" @cancel="arrayModal.open=false">
  <a-alert v-if="arrayModal.error" type="error" :message="arrayModal.error" show-icon class="array-modal-alert"/>
  <IncomingFormFields v-if="arrayModal.raw&&itemIsObject(arrayModal.raw)" :schema="itemSchema(arrayModal.raw)" :model-value="(arrayModal.draft??{}) as Record<string,unknown>" :prefix="`${prefix}${arrayModal.key}[modal].`" :disabled="disabled" :context="{...context,...modelValue}" :locked-fields="lockedFields" @update:model-value="v=>{arrayModal.draft=v;arrayModal.error=''}"/>
  <div v-else-if="arrayModal.raw" class="master-form" style="grid-template-columns:1fr">
   <label><span class="form-field-label">{{label(arrayModal.key)}}</span>
    <IncomingReferencePicker v-if="referenceFields.has(arrayModal.key)" :field="arrayModal.key" :model-value="arrayModal.draft" :context="{...context,...modelValue}" :disabled="disabled" @update:model-value="v=>{arrayModal.draft=v;arrayModal.error=''}"/>
    <input v-else :value="arrayModal.draft" class="master-native-input" :aria-label="label(arrayModal.key)" :disabled="disabled" @input="arrayModal.draft=text($event);arrayModal.error=''"/>
   </label>
  </div>
  <template #footer><a-button type="primary" @click="confirmArrayModal">确定</a-button><a-button @click="arrayModal.open=false">取消</a-button></template>
 </a-modal>

 <a-modal :open="removeModal.open" centered :width="420" :mask-closable="false" title="确认移除明细" @cancel="removeModal.open=false">
  <p>确定移除第 {{removeModal.index+1}} 条「{{label(removeModal.key)}}」记录吗？保存单据前可通过取消恢复。</p>
  <template #footer><a-button type="primary" danger @click="confirmRemoveArray">确认移除</a-button><a-button @click="removeModal.open=false">取消</a-button></template>
 </a-modal>
</div></template>
<style scoped>
fieldset{border:1px solid #e2e8f0;border-radius:6px;padding:12px 14px;min-width:0;background:#fafcff}
legend{width:auto;font-size:13px;font-weight:600;line-height:1.4;color:#334155;padding:0 6px;margin-bottom:0;border:0}
.incoming-form select.master-native-input,.incoming-form input.master-native-input,.incoming-form textarea.master-native-input{border:1px solid #d9d9d9;border-radius:6px;background:#fff;color:#1f2937;font-size:14px;min-height:32px;padding:4px 11px;box-sizing:border-box;transition:border-color .2s}
.incoming-form select.master-native-input:hover,.incoming-form input.master-native-input:hover,.incoming-form textarea.master-native-input:hover{border-color:#4096ff}
.incoming-form select.master-native-input:focus,.incoming-form input.master-native-input:focus,.incoming-form textarea.master-native-input:focus{outline:none;border-color:#1677ff;box-shadow:0 0 0 2px rgba(5,145,255,.12)}
.array-child-card{border:1px solid #e2e8f0;border-radius:6px;background:#fff;padding:14px 16px;min-width:0}
.array-child-head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:12px}
.array-child-head strong{font-size:14px;font-weight:600;color:#152d4c}
.array-table-wrap{overflow-x:auto}
.array-summary-table{width:100%;border-collapse:collapse;font-size:13px}
.array-summary-table th,.array-summary-table td{padding:9px 10px;border-bottom:1px solid #edf2f7;text-align:left;vertical-align:middle;white-space:normal;overflow-wrap:anywhere}
.array-summary-table th{background:#f8fafc;color:#475569;font-weight:600;white-space:nowrap}
.array-summary-table .col-idx{width:46px;white-space:nowrap;color:#64748b}
.array-summary-table .col-ops{width:112px;white-space:nowrap;position:sticky;right:0;background:#fff;box-shadow:-4px 0 8px -4px rgba(15,23,42,.12)}
.array-summary-table th.col-ops{background:#f8fafc}
.array-empty{text-align:center!important;color:#64748b;padding:20px 12px!important}
.array-modal-alert{margin-bottom:14px}
</style>
