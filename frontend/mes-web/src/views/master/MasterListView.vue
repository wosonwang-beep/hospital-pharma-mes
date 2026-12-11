<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { api, errorMessage, type Page } from '../../api/http'
import { useAuthStore } from '../../stores/auth'
import TableOverflowHint from '../../components/TableOverflowHint.vue'
import ReadReference from './ReadReference.vue'
import BusinessReference from './BusinessReference.vue'
import DictionarySelect from '../../components/DictionarySelect.vue'
import {dictionaryLabels} from '../admin/dictionaryModel'
import { resource, statusLabel, type MasterRecord } from '../../master/resources'
const route=useRoute(),router=useRouter(),auth=useAuthStore()
const def=computed(()=>resource(String(route.meta.resource)))
const data=ref<Page<MasterRecord>>({items:[],total:0,page:0,size:20}),busy=ref(false),error=ref('')
const query=reactive<Record<string,string>>({}),keyword=ref(''),sort=ref('id,desc'),dictLabels=ref<Record<string,Record<string,string>>>({})
const codeColumnWidths:Record<string,Record<string,number>>={equipment:{equipmentCode:210,equipmentName:160,equipmentType:120,location:140},organizations:{orgCode:210,orgName:210,orgType:100,parentId:180},qualifications:{userId:150,qualificationCode:250}}
const preserveCodes=computed(()=>Boolean(codeColumnWidths[def.value.key]))
function fieldColumn(key:string){const width=codeColumnWidths[def.value.key]?.[key];return width?{width,...(key.endsWith('Code')?{className:'master-code-cell'}:{})}:{}}
const columns=computed(()=>[...def.value.fields.map(f=>({title:f.label,dataIndex:f.key,sorter: f.kind!=='date' && !f.key.endsWith('Id') && f.key!=='baseUnitName' && f.key!=='storageCondition',...(f.kind==='date'?{width:108}:{}),...fieldColumn(f.key)})),...(def.value.key==='units'||def.value.key==='unit-conversions'?[]:[{title:def.value.key==='suppliers'?'资格状态':'状态',dataIndex:def.value.key==='suppliers'?'qualificationStatus':'status',sorter:true,width:def.value.key==='suppliers'?100:76}]),...(def.value.key==='materials'?[]:[{title:'更新时间',dataIndex:'updatedAt',sorter:true,width:142}]),{title:'操作',key:'actions',width:112,fixed:'right' as const}])
async function load(page=0){busy.value=true;error.value='';try{
 const params={keyword:keyword.value||undefined,...Object.fromEntries(Object.entries(query).filter(([,v])=>v)),...(def.value.key==='materials'?{excludeFinished:true}:{}),page,size:20,sort:sort.value}
 await router.replace({query:Object.fromEntries(Object.entries(params).map(([k,v])=>[k,v===undefined?undefined:String(v)]))})
 data.value=await api<Page<MasterRecord>>({url:`/${def.value.key}`,params})
 await loadDictLabels()
}catch(e){error.value=errorMessage(e)}finally{busy.value=false}}
async function loadDictLabels(){
 const map:Record<string,Record<string,string>>={}
 const fields=def.value.fields,items=data.value.items
 const codes=[...new Set(fields.flatMap(field=>field.dictCode?[field.dictCode]:[]))]
 await Promise.all(codes.map(async code=>{
  const keys=fields.filter(field=>field.dictCode===code).map(field=>field.key)
  const values=items.flatMap(record=>keys.map(key=>String(record[key]??'')))
  try{map[code]=await dictionaryLabels(code,values)}catch{map[code]={}}
 }))
 dictLabels.value=map
}
function dictionaryCode(key:string){return def.value.fields.find(field=>field.key===key)?.dictCode}
function dictionaryText(key:string,value:unknown){const raw=String(value??'');if(!raw)return '—';const code=dictionaryCode(key);return (code?dictLabels.value[code]?.[raw]:undefined)??raw}
function reset(){keyword.value='';for(const k of Object.keys(query))query[k]='';sort.value='id,desc';void load(0)}
function sorted(_p:unknown,_f:unknown,s:{field?:string;order?:string}){sort.value=s.field&&s.order?`${s.field},${s.order==='ascend'?'asc':'desc'}`:'id,desc';void load(0)}
function open(id?:string,edit=false){void router.push({path:`/master/${def.value.key}${id?`/${id}${edit?'/edit':''}`:'/create'}`,query:route.query})}
function display(value:unknown){if(value===null||value===undefined||value==='')return '—';if(typeof value==='string'&&statusLabel[value])return statusLabel[value];return String(value)}
function displayDate(value:unknown){const raw=display(value);return raw==='—'?raw:raw.slice(0,10)}
function displayDateTime(value:unknown){if(value===null||value===undefined||value==='')return '—';const date=new Date(String(value));if(Number.isNaN(date.getTime()))return String(value);return new Intl.DateTimeFormat('zh-CN',{timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false}).format(date)}
watch(()=>route.meta.resource,()=>{keyword.value=String(route.query.keyword??'');sort.value=String(route.query.sort??'id,desc');for(const k of Object.keys(query))delete query[k];for(const f of def.value.filters)query[f.key]=String(route.query[f.key]??'');void load(Number(route.query.page??0))},{immediate:true})
</script>
<!-- UI Template: T1 Query/List; all existing master resource lists. -->
<template><main data-ui-template="T1" class="admin-page master-page t1-query-list" :class="{'material-query-page':def.key==='materials'}"><header class="admin-page-header"><div><h1>{{def.title}}</h1></div><a-button v-if="auth.can(`master:${def.permission}:create`)" type="primary" @click="open()">＋ 新增</a-button></header>
<a-card title="查询条件" class="query-card"><form class="query-form" @submit.prevent="load(0)"><label><span class="form-field-label">编码 / 关键字</span><a-input v-model:value="keyword" allow-clear placeholder="请输入" /></label>
<label v-for="field in def.filters" :key="field.key"><span class="form-field-label">{{field.label}}</span><BusinessReference v-if="['fromUnitId','toUnitId','userId'].includes(field.key)" :model-value="query[field.key]" :resource="field.key==='userId'?'users':'units'" :label="field.label" @update:model-value="v=>query[field.key]=v??''"/><DictionarySelect v-else-if="field.dictCode" :dict-code="field.dictCode" :model-value="query[field.key]" @update:model-value="v=>query[field.key]=v??''"/><a-select show-search option-filter-prop="children" v-else-if="field.kind==='select'" :value="query[field.key]||undefined" placeholder="请选择" allow-clear @change="(v:unknown)=>query[field.key]=v==null?'':String(v)"><a-select-option v-for="v in field.choices" :key="v" :value="v">{{statusLabel[v]??v}}</a-select-option></a-select><input v-else-if="field.kind==='date'" v-model="query[field.key]" type="date" class="master-native-input"/><a-input v-else v-model:value="query[field.key]" placeholder="请输入" allow-clear/></label>
<a-space><a-button type="primary" html-type="submit">查询</a-button><a-button @click="reset">重置</a-button></a-space></form></a-card>
<a-alert v-if="error" type="error" :message="error" show-icon/>
<a-card title="数据列表" class="result-card"><div class="master-toolbar"><a-space><a-button v-if="def.permission==='uom'&&def.key==='units'" @click="router.push('/master/unit-conversions')">单位换算</a-button><a-button v-if="def.key==='equipment'&&auth.can('master:qualification:view')" @click="router.push('/master/qualifications')">人员资格</a-button></a-space><span>共 {{data.total}} 条记录</span></div>
<TableOverflowHint :enabled="true"><a-table :columns="columns" :data-source="data.items" row-key="id" :loading="busy" :pagination="false" :table-layout="preserveCodes?'auto':undefined" :scroll="{x:preserveCodes?'max-content':920}" @change="sorted"><template #bodyCell="{column,record}"><template v-if="column.key==='actions'"><a-button v-if="auth.can(`master:${def.permission}:update`)&&record.allowedActions.includes('UPDATE')" type="link" @click="open(record.id,true)">编辑</a-button><a-button type="link" @click="open(record.id)">查看</a-button></template><a-tag v-else-if="column.dataIndex==='status'||column.dataIndex==='qualificationStatus'" :color="column.dataIndex==='qualificationStatus'?(record.qualificationStatus==='合格'?'success':record.qualificationStatus==='不合格'?'error':'warning'):record.status==='ACTIVE'?'success':record.status==='MAINTENANCE'?'warning':'default'">{{display(record[column.dataIndex])}}</a-tag><strong v-else-if="def.key==='materials'&&column.dataIndex==='materialCode'" class="t1-business-id">{{display(record[column.dataIndex])}}</strong><span v-else-if="dictionaryCode(column.dataIndex)">{{dictionaryText(column.dataIndex,record[column.dataIndex])}}</span><ReadReference v-else-if="['fromUnitId','toUnitId','materialId','userId','parentId'].includes(column.dataIndex)" :field="column.dataIndex" :value="record[column.dataIndex]"/><template v-else-if="column.dataIndex==='validTo'||column.dataIndex==='validFrom'||column.dataIndex==='calibrationDueDate'">{{displayDate(record[column.dataIndex])}}</template><template v-else-if="column.dataIndex==='updatedAt'">{{displayDateTime(record.updatedAt)}}</template><template v-else-if="def.key==='materials'&&column.dataIndex==='storageCondition'">{{display(record.storageCondition)}}</template><template v-else>{{display(record[column.dataIndex])}}</template></template></a-table></TableOverflowHint>
<div class="table-footer"><span>第 {{data.page+1}} 页</span><a-pagination :current="data.page+1" :page-size="data.size" :total="data.total" :show-size-changer="false" @change="(p:number)=>load(p-1)"/></div></a-card></main></template>
<style scoped>
.master-page :deep(.ant-table-cell){white-space:normal;overflow-wrap:anywhere;word-break:break-word}
.master-page :deep(.ant-table-cell.master-code-cell){white-space:nowrap;overflow-wrap:normal;word-break:normal}
.master-page :deep(.ant-table-cell-fix-right){white-space:nowrap}
</style>
