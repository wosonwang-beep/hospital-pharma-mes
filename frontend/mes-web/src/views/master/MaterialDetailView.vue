<script setup lang="ts">
import {computed,onBeforeUnmount,ref,reactive,watch} from 'vue'
import {onBeforeRouteLeave,useRoute,useRouter} from 'vue-router'
import axios from 'axios'
import {api,errorMessage,idempotencyKey,type Page} from '../../api/http'
import {useAuthStore} from '../../stores/auth'
import {statusLabel,type MasterRecord} from '../../master/resources'
import {materialFields,materialDisplayFields,materialDisplaySections,initialMaterialForm,materialPayload} from '../../master/material'
import MaterialSuppliers from './MaterialSuppliers.vue'
import DictionarySelect from '../../components/DictionarySelect.vue'
import MaterialConversions from './MaterialConversions.vue'
interface Unit {id:string;unitCode:string;unitName:string}
const route=useRoute(),router=useRouter(),auth=useAuthStore(),record=ref<MasterRecord|null>(null),form=reactive(initialMaterialForm()),units=ref<Unit[]>([]),error=ref(''),busy=ref(false),conflict=ref(false),reason=ref(''),invalidFields=ref<Record<string,string>>({})
const baseline=ref(''),skipLeaveGuard=ref(false)
const dirty=computed(()=>!readonly.value&&!skipLeaveGuard.value&&JSON.stringify(form)!==baseline.value)

const visibleSections=computed(()=>materialDisplaySections)
function sectionFields(keys:string[]){return keys.map(key=>materialDisplayFields.find(f=>f.key===key)!)}
const create=computed(()=>route.meta.mode==='create'),readonly=computed(()=>route.meta.mode==='view')
let pendingKey=idempotencyKey(),pendingBody=''
async function searchUnits(keyword=''){if(!auth.can('master:uom:view'))return;try{const result=await api<Page<Unit>>({url:'/units',params:{keyword,size:100}});const selected=units.value.filter(u=>[form.baseUnitId,form.packUnitId].includes(u.id));units.value=[...result.items,...selected.filter(u=>!result.items.some(n=>n.id===u.id))]}catch(e){error.value=errorMessage(e)}}
async function load(){error.value='';conflict.value=false;invalidFields.value={};skipLeaveGuard.value=false;record.value=null;Object.assign(form,initialMaterialForm());reason.value='';try{if(!create.value){record.value=await api<MasterRecord>({url:`/materials/${route.params.id}`});for(const f of materialFields){const value=record.value[f.key];form[f.key]=f.kind==='datetime'&&typeof value==='string'?value.replace(/Z$/,''):value??null}units.value=[{id:String(record.value.baseUnitId),unitCode:String(record.value.baseUnitCode??''),unitName:String(record.value.baseUnitName??'')},...(record.value.packUnitId?[{id:String(record.value.packUnitId),unitCode:'',unitName:String(record.value.packUnitName??'')}]:[])]}baseline.value=JSON.stringify(form);await searchUnits()}catch(e){error.value=errorMessage(e)}}
function validateForm():boolean{
 const errs:Record<string,string>={}
 for(const f of materialDisplayFields){
  if(!create.value&&f.key==='materialCode')continue
  const val=form[f.key]
  if(f.required&&(val===null||val===undefined||String(val).trim()===''))errs[f.key]=`请填写${f.label}`
 }
 if(form.shelfLifeDays!==null&&form.shelfLifeDays!==undefined&&String(form.shelfLifeDays).trim()!==''){
  const n=Number(form.shelfLifeDays)
  if(!Number.isInteger(n)||n<1||n>36500)errs.shelfLifeDays='有效期须为1至36500天'
 }
 invalidFields.value=errs
 const first=Object.values(errs)[0]
 if(first){error.value=first;return false}
 return true
}
async function save(disable=false){busy.value=true;error.value='';invalidFields.value={};try{if(!disable&&!validateForm()){await Promise.resolve();document.querySelector<HTMLElement>('.material-detail-page [aria-invalid="true"], .material-detail-page .ant-alert-error')?.focus();return}const r=record.value;const body=disable?{reason:'基础资料维护（系统记录）'}:{...materialPayload(form,!create.value),...(!create.value?{reason:'基础资料维护（系统记录）'}:{})};const url=create.value?'/materials':`/materials/${r?.id}${disable?'/disable':''}`,method=create.value||disable?'POST':'PUT';const encoded=JSON.stringify({url,body});if(encoded!==pendingBody){pendingKey=idempotencyKey();pendingBody=encoded}const updated=await api<MasterRecord>({url,method,data:body,headers:{'Idempotency-Key':pendingKey,}});record.value=updated;reason.value='';pendingBody='';skipLeaveGuard.value=true;await router.push({path:`/master/materials/${updated.id}`,query:route.query})}catch(e){const raw=e instanceof Error&&!axios.isAxiosError(e)?e.message:errorMessage(e);const errCode=axios.isAxiosError(e)?String(e.response?.data?.code??''):'';const isDup=errCode==='DUPLICATE_CODE'||/already exists/i.test(raw);error.value=isDup?'物料编码已存在，请使用其他编码':raw;conflict.value=!create.value&&axios.isAxiosError(e)&&e.response?.status===409&&!isDup}finally{busy.value=false}}
function edit(){void router.push({path:`/master/materials/${record.value?.id}/edit`,query:route.query})}
onBeforeRouteLeave(()=>!dirty.value||window.confirm('离开页面将放弃未保存的修改，是否继续？'))
function beforeUnload(event:BeforeUnloadEvent){if(dirty.value){event.preventDefault();event.returnValue=''}}
window.addEventListener('beforeunload',beforeUnload)
onBeforeUnmount(()=>window.removeEventListener('beforeunload',beforeUnload))
watch(()=>route.fullPath,load,{immediate:true})
</script>
<!-- UI Template: T2 create/edit; T3 read-only material detail. Global UI V2. -->
<template><main :data-ui-template="readonly?'T3':'T2'" class="admin-page master-page material-detail-page" :class="{'material-form-page':!readonly}"><header class="admin-page-header"><div><a-button v-if="readonly" type="link" @click="router.push({path:'/master/materials',query:route.query})">← 返回物料列表</a-button><h1>{{create?'新增物料':readonly?'物料基本信息':'编辑物料'}}</h1><p v-if="record&&readonly" class="material-object-summary"><strong>{{record.materialName}}</strong><span>{{record.materialCode}}</span><a-tag :color="record.status==='ACTIVE'?'green':undefined">{{statusLabel[String(record.status)]}}</a-tag></p></div><a-button v-if="readonly&&auth.can('master:material:update')" type="primary" @click="edit">维护基本信息</a-button></header>
<a-alert v-if="error" tabindex="-1" role="alert" type="error" :message="error" show-icon/><a-alert v-if="conflict" type="warning" message="记录已变化，输入已保留，请重新加载后继续。"><template #action><a-button @click="load">重新加载</a-button></template></a-alert>
<a-card  class="form-section material-basic-card"><form id="material-basic-form" class="master-form" novalidate @submit.prevent="save()"><section v-for="(section,index) in visibleSections" :key="section.title" class="material-field-section" :class="`material-group-${index}`"><h3 class="material-section-title">{{section.title}}</h3><label v-for="f in sectionFields(section.keys)" :key="f.key" :class="{'form-full-row':f.key==='remark','field-has-error':!!invalidFields[f.key]}"><span class="form-field-label">{{f.label}}<span v-if="f.required&&!readonly&&!(!create&&f.key==='materialCode')" class="required-mark" aria-hidden="true"> *</span></span>
<span v-if="readonly" class="master-read-value">{{f.key==='baseUnitId'?record?.baseUnitName:f.key==='packUnitId'?(record?.packUnitName??'—'):form[f.key]===null?'—':typeof form[f.key]==='boolean'?(form[f.key]?'是':'否'):form[f.key]}}</span>
<input v-else-if="f.kind==='boolean'" v-model="form[f.key]" type="checkbox"/>
<span v-else class="material-field-control"><a-select v-if="f.kind==='unit'" :value="typeof form[f.key]==='string'&&form[f.key]?String(form[f.key]):undefined" :aria-label="f.label" show-search :filter-option="false" :allow-clear="!f.required" :disabled="!auth.can('master:uom:view')" placeholder="请选择" @search="searchUnits" @change="(v:unknown)=>form[f.key]=v==null?null:String(v)"><a-select-option v-for="u in units" :key="u.id" :value="u.id">{{u.unitName}} {{u.unitCode?`（${u.unitCode}）`:''}}</a-select-option></a-select>
<DictionarySelect v-else-if="f.key==='materialType'" dict-code="MATERIAL_TYPE" :model-value="typeof form[f.key]==='string'?String(form[f.key]):null" :required="f.required" @update:model-value="value=>form[f.key]=value"/><input v-else-if="f.key==='remark'" type="text" :value="String(form[f.key]??'')" class="master-native-input" :maxlength="f.max??undefined" @input="form[f.key]=($event.target as HTMLInputElement).value"/>
<input v-else v-model="form[f.key]" class="master-native-input" :type="f.kind==='datetime'?'datetime-local':f.kind==='number'?'number':'text'" :min="f.key==='shelfLifeDays'?1:undefined" :max="f.key==='shelfLifeDays'?36500:undefined" :step="f.key==='shelfLifeDays'?1:undefined" :required="f.required" :maxlength="f.max??undefined" :disabled="!create&&f.key==='materialCode'" :aria-invalid="invalidFields[f.key]?'true':undefined"/>
<small v-if="invalidFields[f.key]" class="field-inline-error" role="alert">{{invalidFields[f.key]}}</small></span>
</label></section></form></a-card>
<template v-if="record"><MaterialConversions class="material-conversions-card"  :material-id="record.id" :base-unit-id="String(record.baseUnitId)" :writable="!readonly"/><MaterialSuppliers  :material-id="record.id" :material-name="String(record.materialName??record.materialCode)" :writable="!readonly&&record.status!=='INACTIVE'&&auth.can('master:material:update')"/>
<a-card title="状态" class="form-section material-audit-card"><div class="material-audit-controls"><a-tag :color="record.status==='ACTIVE'?'success':'default'">{{statusLabel[String(record.status)]}}</a-tag><template v-if="readonly&&record.status==='ACTIVE'&&auth.can('master:material:disable')"><a-button danger :disabled="busy||conflict" @click="save(true)">停用物料</a-button></template></div></a-card></template>
<a-card v-if="create" title="状态" class="form-section material-audit-card"><a-tag color="success">启用（保存后）</a-tag></a-card><p v-if="create" class="muted">保存基本信息后可维护单位换算、多个供应商和首选供应商。</p><footer v-if="!readonly" class="material-form-actions"><a-button type="primary" html-type="submit" form="material-basic-form" :loading="busy" :disabled="conflict">保存基本信息</a-button><a-button @click="router.push({path:'/master/materials',query:route.query})">取消</a-button></footer></main></template>

<style>
.material-detail-page .material-object-summary { display:flex; align-items:center; flex-wrap:wrap; gap:12px; }
.material-detail-page .material-object-summary strong { color:var(--mes-ui-text); font-size:17px; font-weight:600; }
.material-detail-page .material-object-summary .ant-tag { margin:0; }
#app .material-detail-page .material-basic-card .master-form { max-width:1100px; grid-template-columns:repeat(2,minmax(0,1fr)); gap:20px 0; }
.material-detail-page .material-field-section { min-width:0; display:grid; align-content:start; gap:12px; }
.material-detail-page .material-group-0 { grid-column:1; grid-row:1; padding-right:32px; }
.material-detail-page .material-group-1 { grid-column:1; grid-row:2; padding-right:32px; padding-top:16px; border-top:1px solid var(--mes-ui-border); }
.material-detail-page .material-group-2 { grid-column:2; grid-row:1; padding-left:32px; border-left:1px solid var(--mes-ui-border); }
.material-detail-page .material-group-3 { grid-column:2; grid-row:2; padding-left:32px; padding-top:16px; border-left:1px solid var(--mes-ui-border); border-top:1px solid var(--mes-ui-border); }
#app .material-detail-page .material-basic-card .material-section-title { margin:0 0 8px; color:var(--mes-ui-text); font-size:16px; font-weight:600; line-height:24px; border-left:3px solid var(--mes-ui-primary); padding-left:12px; }
#app .material-detail-page .material-field-section>label,
#app .material-detail-page .material-basic-card .master-form>label { display:grid; grid-template-columns:130px minmax(0,1fr); gap:12px; min-width:0; min-height:34px; align-items:center; font-size:14px; color:var(--mes-ui-secondary); }
#app .material-detail-page .material-basic-card .master-read-value { padding:0; line-height:22px; overflow-wrap:anywhere; }
#app .material-detail-page[data-ui-template="T3"] .material-basic-card .master-form { max-width:none; }
#app .material-detail-page[data-ui-template="T3"] .material-field-section { gap:8px; }
#app .material-detail-page[data-ui-template="T3"] .material-field-section .form-field-label { line-height:22px; }
#app .material-detail-page[data-ui-template="T3"] .material-field-section>label { min-height:24px; }
#app .material-detail-page .material-quality-only .material-field-section { grid-column:1/-1; grid-row:auto; padding:0; border:0; }
#app .material-detail-page .material-field-section textarea { min-height:100px; }
#app .material-detail-page .material-field-section input[type="checkbox"] { width:16px; height:16px; margin:0; justify-self:start; }
#app .material-detail-page .material-conversions-card .ant-empty { margin:12px 0; }
#app .material-detail-page .material-conversions-card .ant-empty-image { height:40px; margin-bottom:6px; }
.material-detail-page .material-audit-controls { display:flex; align-items:center; flex-wrap:wrap; gap:24px; }
#app .material-detail-page .material-audit-controls .form-inline-row { flex:1; margin:0; min-width:300px; }
.material-detail-page .material-form-actions { position:static; margin-top:16px; display:flex; justify-content:flex-end; align-items:center; gap:12px; padding:12px 20px; background:var(--mes-ui-surface); border:1px solid var(--mes-ui-border); border-radius:8px; }
.material-detail-page .material-field-control { display:block; min-width:0; width:100%; }
.material-detail-page .material-field-control .ant-select { width:100%; }
.material-detail-page .field-has-error :is(.master-native-input,.ant-select-selector) { border-color:#cf3444 !important; }
.material-detail-page .field-inline-error { display:block; margin-top:4px; font-size:12px; line-height:18px; color:#cf3444; }
#app .material-detail-page .material-basic-card :is(input,textarea,.ant-select) { scroll-margin-bottom:88px; }
@media(max-width:900px) {
 #app .material-detail-page .material-basic-card .master-form { grid-template-columns:1fr; }
 #app .material-detail-page .material-field-section { grid-column:1; grid-row:auto; padding:0; border:0; }
 #app .material-detail-page .material-field-section+.material-field-section { border-top:1px solid var(--mes-ui-border); padding-top:16px; }
 #app .material-detail-page .material-field-section>label,
 #app .material-detail-page .material-basic-card .master-form>label { grid-template-columns:95px minmax(0,1fr); }
}
</style>

<style>
/* Approved material T2/T3: row-major 3-column fields, labels inline, one-line remark. */
#app .material-detail-page .material-basic-card .master-form {max-width:none;display:block;}
#app .material-detail-page .material-basic-card .material-field-section {display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px 18px;padding:16px 20px;border:0;}
#app .material-detail-page .material-basic-card .material-field-section .material-section-title {grid-column:1/-1;}
#app .material-detail-page .material-basic-card .material-field-section>label {display:grid;grid-template-columns:100px minmax(0,1fr);gap:8px;min-width:0;align-items:center;}
#app .material-detail-page .material-basic-card .material-field-section>label.form-full-row {grid-column:1/-1;}
#app .material-detail-page .material-basic-card .material-field-section>label.form-full-row input {width:100%;min-height:34px;}
@media(max-width:1150px){#app .material-detail-page .material-basic-card .material-field-section{grid-template-columns:repeat(2,minmax(0,1fr));}}
@media(max-width:760px){#app .material-detail-page .material-basic-card .material-field-section{grid-template-columns:1fr;}#app .material-detail-page .material-basic-card .material-field-section>label{grid-template-columns:96px minmax(0,1fr);}}
</style>
