<script setup lang="ts">
import {computed,ref,watch} from 'vue'
import {useRoute,useRouter,onBeforeRouteLeave,onBeforeRouteUpdate} from 'vue-router'
import {api} from '../../api/http'
import {useAuthStore} from '../../stores/auth'
import {useControlledRequest} from '../../api/controlled'
import {productionOperations,productionActions,formSchema} from './productionModel'
import {schemas,commandBody,serverAllows} from '../quality/incomingModel'
import IncomingFormFields from '../quality/IncomingFormFields.vue'
import IncomingFacts from '../quality/IncomingFacts.vue'
import ReadReference from '../master/ReadReference.vue'
import BatchOverview from './BatchOverview.vue'
import {frozenPrescriptionItems} from './frozenPrescription'
import {display} from '../quality/incomingModel'
import BatchQualityControls from '../quality/BatchQualityControls.vue'
const route=useRoute(),router=useRouter(),auth=useAuthStore(),request=useControlledRequest(),{busy,error,conflict}=request
const record=ref<Record<string,unknown>|null>(null),form=ref<Record<string,unknown>>({}),selected=ref(''),executions=ref<Record<string,unknown>[]>([]),reservations=ref<Record<string,unknown>[]>([]),saved=ref(false)
const quantityControls=ref<{closeForAction:()=>boolean}|null>(null)
function syncQuantityBatch(row:Record<string,unknown>){if(record.value&&String(record.value.id)===String(row.id)&&Number(row.versionNo)>=Number(record.value.versionNo??-1))record.value=row}
const batch=computed(()=>route.meta.resource==='batches'),base=computed(()=>batch.value?'/main-batches':'/production-orders'),ui=computed(()=>batch.value?'/production/batches':'/production/orders'),title=computed(()=>batch.value?'生产指令':'生产订单（历史查询）'),create=computed(()=>route.meta.mode==='create'),edit=computed(()=>route.meta.mode==='edit'),permission=computed(()=>batch.value?'production:batch':'production:order')
const orderCanEdit=computed(()=>!batch.value&&auth.can('production:order:update')&&record.value?.status==='DRAFT'&&serverAllows(record.value,'EDIT'))
const operation=computed(()=>selected.value?productionOperations.find(o=>o.path===`${base.value}/{id}/${selected.value}`):undefined)
const schemaName=computed(()=>operation.value?.schema??(batch.value&&edit.value&&record.value?.productionSchemaVersion!==2?'BatchLegacyEdit':`${batch.value?'Batch':'Order'}${create.value?'Create':'Edit'}`))
const actions=computed(()=>batch.value?['release','start','complete-production','sub-batches','reservations','submit-qa'].filter(a=>{const op=productionOperations.find(o=>o.path===`${base.value}/{id}/${a}`);return op&&auth.can(op.permission)&&(record.value?.allowedActions instanceof Array?record.value.allowedActions.includes(a==='sub-batches'?'ADD_SUBBATCH':a.split('-').join('_').toUpperCase()):false)}):[])
const formContext=computed(()=>({...record.value,formulaItems:frozenPrescriptionItems(record.value)}))
let generation=0,formRecord=''
async function load(){
 const ticket=++generation,url=`${base.value}/${route.params.id}`,isBatch=batch.value,isCreate=create.value,isEdit=edit.value
 busy.value=true;request.clear();record.value=null;executions.value=[];reservations.value=[]
 try{
  if(isCreate&&!isBatch){await router.replace('/production/batches/create');return}
  if(isCreate){form.value={};return}
  const data=await api<Record<string,unknown>>({url})
  if(ticket!==generation)return
  record.value=data
  if(!isBatch&&isEdit&&!orderCanEdit.value){form.value={};await router.replace({path:`/production/orders/${data.id}`,query:route.query});return}
  if(isEdit){if(formRecord!==url||!Object.keys(form.value).length)form.value={...data};formRecord=url}
  if(isBatch){
   if(auth.can('mes:execution:view')){
    const data=await api<Record<string,unknown>[]>({url:`${url}/execution-units`})
    if(ticket!==generation)return
    executions.value=data
   }
   if(auth.can('wms:reservation:view')){
    const data=await api<Record<string,unknown>[]>({url:`${url}/reservations`})
    if(ticket!==generation)return
    reservations.value=data
   }
  }
 }catch(e){if(ticket===generation)await request.failure(e)}finally{if(ticket===generation)busy.value=false}
}
function open(action:string){if(busy.value||!confirmDiscard()||quantityControls.value?.closeForAction?.()===false)return;selected.value=action;form.value={};saved.value=false;request.clear()}
function cancelForm(){if(busy.value)return;if(selected.value){if(!confirmDiscard())return;selected.value='';form.value={};request.clear();return}void router.push({path:ui.value,query:route.query})}
async function save(){if(!batch.value&&(!edit.value||!orderCanEdit.value||busy.value))return;busy.value=true;try{const body=commandBody(schemas[schemaName.value]!,{...form.value,...(record.value?{versionNo:record.value.versionNo}:{})}) as Record<string,unknown>;if(record.value&&schemas[schemaName.value]!.properties?.versionNo)body.versionNo=record.value.versionNo;const url=create.value?base.value:`${base.value}/${route.params.id}${selected.value?'/'+selected.value:''}`;const result=await request.mutate<Record<string,unknown>>(url,create.value||selected.value?'POST':'PUT',body,record.value?.versionNo as number|undefined);saved.value=true;selected.value='';form.value={};if(create.value||edit.value)await router.replace(`${ui.value}/${result.id}`);else await load()}catch(e){await request.failure(e)}finally{busy.value=false}}
function confirmDiscard(){return saved.value||!Object.keys(form.value).length||window.confirm('离开将放弃未保存输入，是否继续？')}
onBeforeRouteLeave(confirmDiscard)
onBeforeRouteUpdate((to,from)=>to.fullPath===from.fullPath||confirmDiscard())
watch(()=>route.fullPath,()=>{selected.value='';saved.value=false;void load()},{immediate:true})
</script>
<template><main class="admin-page master-page" :data-ui-template="create||edit?'T2':batch?'T4':'T3'"><header v-if="!batch||create||edit||!record" class="admin-page-header"><div><a-button v-if="!create&&!edit" type="link" @click="router.push({path:ui,query:route.query})">← 返回列表</a-button><h1>{{create?'新增':edit?'编辑':''}}{{title}}</h1><p v-if="record&&!edit">{{record.batchNo??record.orderNo}} <a-tag>{{display(record.status)}}</a-tag></p></div><a-space wrap><a-button v-if="record&&!edit&&auth.can(`${permission}:update`)&&record.status==='DRAFT'&&(batch||orderCanEdit)" @click="router.push({path:`${ui}/${record.id}/edit`,query:route.query})">编辑</a-button><a-button v-for="a in actions" :key="a" @click="open(a)">{{productionActions[a]}}</a-button><a-button v-if="batch&&record&&auth.can('qa:batch-review')" @click="router.push(`/qa/batches/${record.id}/review`)">QA 批审</a-button><a-button v-if="batch&&record&&auth.can('trace:view')" @click="router.push({path:'/trace',query:{mainBatchId:String(record.id)}})">完整追溯</a-button></a-space></header><a-alert v-if="error" :message="error" type="error"/><a-alert v-if="conflict" type="warning" message="记录已变化，输入已保留。"><template #action><a-button @click="load">重新加载</a-button></template></a-alert>
<BatchOverview v-if="batch&&record&&!edit" :record="record" :executions="executions" :reservations="reservations"><template #actions><a-space wrap><a-button v-if="record.status==='DRAFT'&&auth.can('production:batch:update')" @click="router.push(`${ui}/${record.id}/edit`)">编辑</a-button><a-button v-for="a in actions" :key="a" @click="open(a)">{{productionActions[a]}}</a-button></a-space></template><template #quality><BatchQualityControls ref="quantityControls" :batch="record" @sync="syncQuantityBatch" @refresh="load"/></template></BatchOverview>
<a-card v-else-if="record&&!edit" title="生产订单详情" class="form-section order-details"><div class="master-form"><label v-for="[key,title] in [['orderNo','订单编号'],['status','业务状态'],['productId','产品'],['plannedQty','计划数量'],['unitId','单位'],['plannedDate','计划日期']]" :key="key"><span class="form-field-label">{{title}}</span><ReadReference v-if="key==='productId'||key==='unitId'" :field="key!" :value="record[key!]"/><span v-else class="master-read-value">{{display(record[key!])}}</span></label></div><details><summary>更多记录与签名信息</summary><IncomingFacts :value="record"/></details></a-card>
<a-card v-if="create||(record&&(edit||selected)&&(batch||orderCanEdit))" :title="selected?productionActions[selected]:title+'信息'" class="form-section"><form @submit.prevent="save"><IncomingFormFields v-model="form" :schema="formSchema(schemaName)" :context="formContext" :disabled="busy"/><a-space style="margin-top:16px"><a-button type="primary" html-type="submit" :loading="busy" :disabled="conflict">提交</a-button><a-button @click="cancelForm">取消</a-button></a-space></form></a-card></main></template>
<style scoped>.order-details .master-read-value{overflow-wrap:anywhere}</style>
