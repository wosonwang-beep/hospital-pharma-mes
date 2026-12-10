<script setup lang="ts">
import { computed, onBeforeUnmount, reactive, ref, watch } from 'vue'
import { onBeforeRouteLeave, useRoute,useRouter } from 'vue-router'
import axios from 'axios'
import ReadReference from './ReadReference.vue'
import BusinessReference from './BusinessReference.vue'
import DictionarySelect from '../../components/DictionarySelect.vue'
import { dictionaryOptions } from '../admin/dictionaryModel'
import { api,errorMessage,idempotencyKey } from '../../api/http'
import { useAuthStore } from '../../stores/auth'
import { resource,statusLabel,actionLabel,commandBody,type MasterRecord } from '../../master/resources'
const route=useRoute(),router=useRouter(),auth=useAuthStore()
const def=computed(()=>resource(String(route.meta.resource))),create=computed(()=>route.meta.mode==='create'),readonly=computed(()=>route.meta.mode==='view')
const form=reactive<Record<string,string|number|null>>({}),record=ref<MasterRecord|null>(null),reason=ref(''),error=ref(''),busy=ref(false),conflict=ref(false),invalidFields=ref<Record<string,string>>({}),dictLabels=ref<Record<string,Record<string,string>>>({})
const baseline=ref(''),skipLeaveGuard=ref(false)
const dirty=computed(()=>!readonly.value&&!skipLeaveGuard.value&&JSON.stringify({form,reason:reason.value})!==baseline.value)
const dangerousActions=new Set(['DISABLE','REJECT'])
const nonDangerousActions=computed(()=>(record.value?.allowedActions??[]).filter(v=>v!=='UPDATE'&&!dangerousActions.has(v)))
const trailingDangerousActions=computed(()=>(record.value?.allowedActions??[]).filter(v=>dangerousActions.has(v)))
const viewSummary=computed(()=>{
 if(!record.value)return ''
 const code=record.value.supplierCode??record.value.orgCode??record.value.unitCode??record.value.equipmentCode??record.value.qualificationCode??''
 const rawStatus=record.value.status??record.value.qualificationStatus
 const statusText=rawStatus?statusLabel[String(rawStatus)]??String(rawStatus):''
 return [code,statusText].filter(Boolean).join(' · ')
})
let pendingKey=idempotencyKey(),pendingBody=''
async function loadDictLabels(){
 const map:Record<string,Record<string,string>>={}
 for(const f of def.value.fields){
  if(!f.dictCode)continue
  try{const opts=await dictionaryOptions(f.dictCode);map[f.dictCode]=Object.fromEntries(opts.map(o=>[o.value,o.label]))}catch{map[f.dictCode]={}}
 }
 dictLabels.value=map
}
function displayReadValue(f:{key:string;dictCode?:string}){
 const v=form[f.key]
 if(v===null||v===undefined||v==='')return '—'
 const raw=String(v)
 if(statusLabel[raw])return statusLabel[raw]
 if(f.dictCode){const mapped=dictLabels.value[f.dictCode]?.[raw];if(mapped&&mapped!==raw&&!/^[A-Z0-9_]+$/.test(mapped))return mapped}
 return raw
}
async function load(){error.value='';conflict.value=false;invalidFields.value={};skipLeaveGuard.value=false;record.value=null;for(const k of Object.keys(form))delete form[k];reason.value='';try{if(!create.value)record.value=await api<MasterRecord>({url:`/${def.value.key}/${route.params.id}`});for(const f of def.value.fields){const value=record.value?.[f.key];form[f.key]=typeof value==='string'||typeof value==='number'?value:f.kind==='number'?0:null}baseline.value=JSON.stringify({form,reason:reason.value});void loadDictLabels()}catch(e){error.value=errorMessage(e)}}
function validateForm():boolean{
 const errs:Record<string,string>={}
 for(const f of def.value.fields){
  if(!create.value&&f.immutable)continue
  const val=form[f.key]
  if(f.required&&(val===null||val===undefined||String(val).trim()===''))errs[f.key]=`请填写${f.label}`
 }
 if(def.value.key==='unit-conversions'){
  if(form.fromUnitId&&form.toUnitId&&String(form.fromUnitId)===String(form.toUnitId))errs.toUnitId='原单位与目标单位不能相同'
  if(form.factor!==null&&form.factor!==undefined&&String(form.factor).trim()!==''){const n=Number(form.factor);if(!Number.isFinite(n)||n<=0)errs.factor='换算因子必须大于零'}
 }
 if(def.value.key==='units'&&form.scale!==null&&form.scale!==undefined){const n=Number(form.scale);if(!Number.isInteger(n)||n<0||n>12)errs.scale='小数精度须为 0–12 的整数'}
 invalidFields.value=errs
 const firstMsg=Object.values(errs)[0]
 if(firstMsg){error.value=firstMsg;return false}
 return true
}
function friendlyError(e:unknown):string{
 const raw=e instanceof Error&&!axios.isAxiosError(e)?e.message:errorMessage(e)
 if(axios.isAxiosError(e)){
  const code=String(e.response?.data?.code??'')
  if(code==='DUPLICATE_CODE'||/already exists/i.test(raw))return '编码或换算关系已存在，请修改后重试'
  if(code==='ORG_HIERARCHY_INVALID'||raw==='ORG_HIERARCHY_INVALID')return '组织层级关系无效（如车间/工厂须选择合法上级组织）'
 }
 return raw
}
async function save(action='UPDATE'){busy.value=true;error.value='';invalidFields.value={};try{
 if(action==='UPDATE'&&!validateForm()){await Promise.resolve();document.querySelector<HTMLElement>('.master-page [aria-invalid="true"]')?.focus();return}
 if(def.value.key==='suppliers'&&['QUALIFY','REJECT','REVIEW'].includes(action)&&!reason.value.trim())throw new Error('请填写资格评审依据')
 const body=commandBody(def.value,form,!create.value,action,def.value.key==='suppliers'&&reason.value.trim()?reason.value:'基础资料维护（系统记录）')
 const encoded=JSON.stringify({body});if(encoded!==pendingBody){pendingKey=idempotencyKey();pendingBody=encoded}
 const updated=await api<MasterRecord>({url:`/${def.value.key}${create.value?'':`/${route.params.id}`}`,method:create.value?'POST':'PUT',data:body,headers:{'Idempotency-Key':pendingKey,}})
 record.value=updated;pendingBody='';skipLeaveGuard.value=true;await router.push({path:`/master/${def.value.key}/${updated.id}`,query:route.query})
}catch(e){error.value=friendlyError(e);const errCode=axios.isAxiosError(e)?String(e.response?.data?.code??''):'';conflict.value=!create.value&&axios.isAxiosError(e)&&e.response?.status===409&&errCode!=='DUPLICATE_CODE'&&!/already exists/i.test(errorMessage(e));await Promise.resolve();document.querySelector<HTMLElement>('.master-page [aria-invalid="true"], .master-page .ant-alert-error')?.focus()}finally{busy.value=false}}
function back(){void router.push({path:`/master/${def.value.key}`,query:route.query})}
onBeforeRouteLeave(()=>!dirty.value||window.confirm('离开页面将放弃未保存的修改，是否继续？'))
function beforeUnload(event:BeforeUnloadEvent){if(dirty.value){event.preventDefault();event.returnValue=''}}
window.addEventListener('beforeunload',beforeUnload)
onBeforeUnmount(()=>window.removeEventListener('beforeunload',beforeUnload))
watch(()=>route.fullPath,load,{immediate:true})
</script>
<template><main :data-ui-template="readonly?'T3':'T2'" class="admin-page master-page"><header class="admin-page-header"><div><a-button v-if="readonly" type="link" @click="back">← 返回{{def.title}}列表</a-button><h1>{{create?'新增':readonly?'查看':'编辑'}}{{def.title}}</h1><p v-if="readonly&&viewSummary">{{viewSummary}}</p></div><a-button v-if="readonly&&(record?.allowedActions.includes('UPDATE')||(def.key==='suppliers'&&!!record?.allowedActions.length))&&auth.can(`master:${def.permission}:update`)" type="primary" @click="router.push({path:`/master/${def.key}/${record?.id}/edit`,query:route.query})">编辑</a-button></header>
<a-alert v-if="error" tabindex="-1" role="alert" type="error" :message="error" show-icon/><a-alert v-if="conflict" type="warning" message="记录发生冲突，请重新加载后再保存。"><template #action><a-button @click="load">重新加载</a-button></template></a-alert>
<a-card title="基本信息" class="form-section"><form class="master-form master-detail-form" novalidate @submit.prevent="save()"><label v-for="f in def.fields" :key="f.key" :class="{'field-has-error':!!invalidFields[f.key]}"><span class="form-field-label">{{f.label}}<span v-if="f.required&&!readonly&&!(!create&&f.immutable)" class="required-mark" aria-hidden="true"> *</span></span>
<span v-if="readonly&&['fromUnitId','toUnitId','materialId','userId','parentId'].includes(f.key)" class="master-read-value"><ReadReference :field="f.key" :value="form[f.key]"/></span><span v-else-if="readonly" class="master-read-value">{{displayReadValue(f)}}</span>
<span v-else class="master-field-control"><BusinessReference v-if="['fromUnitId','toUnitId','materialId','userId','parentId'].includes(f.key)" v-model="form[f.key]" :resource="f.key==='userId'?'users':f.key==='parentId'?'organizations':f.key==='materialId'?'materials':'units'" :label="f.label" :disabled="!create&&f.immutable" :aria-invalid="invalidFields[f.key]?'true':undefined"/><DictionarySelect v-else-if="f.dictCode" :dict-code="f.dictCode" v-model="form[f.key]" :required="f.required" :disabled="!create&&f.immutable"/><select v-else-if="f.kind==='select'" v-model="form[f.key]" class="master-native-input" :required="f.required" :disabled="!create&&f.immutable" :aria-invalid="invalidFields[f.key]?'true':undefined"><option :value="null">请选择</option><option v-for="v in f.choices" :key="v" :value="v">{{statusLabel[v]??v}}</option></select>
<input v-else-if="f.kind==='number'" v-model.number="form[f.key]" class="master-native-input" type="number" min="0" max="12" step="1" :required="f.required" :aria-invalid="invalidFields[f.key]?'true':undefined"/>
<input v-else v-model="form[f.key]" class="master-native-input" :type="f.kind==='date'?'date':'text'" :inputmode="f.key==='factor'?'decimal':undefined" :required="f.required" :maxlength="f.max" :disabled="!create&&f.immutable" :aria-invalid="invalidFields[f.key]?'true':undefined"/>
<small v-if="invalidFields[f.key]" class="field-inline-error" role="alert">{{invalidFields[f.key]}}</small></span>
</label>
<label v-if="!readonly&&!create&&def.key==='suppliers'"><span class="form-field-label">资格评审依据</span><input v-model="reason" class="master-native-input" maxlength="1000" placeholder="资格评审动作须填写具体依据"/></label>
<a-space v-if="!readonly"><a-button type="primary" html-type="submit" :loading="busy" :disabled="conflict">保存</a-button><a-button v-for="action in nonDangerousActions" :key="action" :disabled="busy||conflict" @click="save(action)">{{actionLabel[action]??action}}</a-button><a-button @click="back">取消</a-button><a-button v-for="action in trailingDangerousActions" :key="action" danger :disabled="busy||conflict" @click="save(action)">{{actionLabel[action]??action}}</a-button></a-space></form></a-card>
</main></template>
<style scoped>
.master-detail-form>label{grid-template-columns:152px minmax(0,1fr)}
.master-detail-form .form-field-label{white-space:nowrap}
.master-field-control{display:block;min-width:0;width:100%}
.field-has-error :is(.master-native-input,:deep(.ant-select-selector)){border-color:#cf3444!important}
.field-inline-error{display:block;margin-top:4px;font-size:12px;line-height:18px;color:#cf3444}
</style>
