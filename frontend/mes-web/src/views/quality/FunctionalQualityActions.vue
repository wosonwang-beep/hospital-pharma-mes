<script setup lang="ts">
import {computed,ref,onBeforeUnmount,watch} from 'vue'
import {onBeforeRouteLeave,onBeforeRouteUpdate} from 'vue-router'
import {api,idempotencyKey} from '../../api/http'
import {useAuthStore} from '../../stores/auth'
import {useControlledRequest} from '../../api/controlled'
import IncomingFacts from './IncomingFacts.vue'
import {productionReferenceFields,productionFactValue,productionFieldLabel} from '../production/productionPresentation'
import {labels,enumLabels} from './incomingModel'
Object.assign(labels,{inventoryDecisions:'库存限制决定',previousDecisionId:'前序决定',previousInventoryStatus:'原库存状态',resultingInventoryStatus:'决定后库存状态',decidedBy:'决定人',decidedAt:'决定时间',clearanceRecords:'清场记录',clearanceRecordId:'清场记录',equipmentUsageId:'设备绑定',outcome:'执行结果',performedBy:'执行人',performedAt:'执行时间',review:'独立复核',decision:'复核决定',ipcInstances:'过程检验',ipcCode:'IPC 编码',definitionSnapshot:'冻结检验标准',currentResultRevisionId:'当前结果修订',ipcInstanceId:'IPC 实例',resultConclusion:'结果结论',reasonForChange:'修订原因',disposition:'有效性决定',methodReference:'检验方法及版本',expectedText:'预期结果',resultType:'结果类型'})
Object.assign(enumLabels,{FREEZE:'冻结',UNFREEZE:'解除冻结',CONFIRMED:'已确认',INVALIDATED:'已批准失效',NUMERIC:'数值',TEXT:'文本'})
type Row=Record<string,unknown>
const props=defineProps<{row:object;kind:'lot'|'operation';guardRoutes?:boolean}>(),emit=defineEmits<{reload:[]}>()
const refreshed=ref<Row|null>(null),reloaded=ref(false)
const data=computed(()=>refreshed.value??props.row as Row),auth=useAuthStore(),request=useControlledRequest(),{busy,error,conflict}=request
const action=ref(''),instance=ref<Row|null>(null),usage=ref(''),outcome=ref('PASS'),disposition=ref('CONFIRMED'),decision=ref('APPROVED'),numeric=ref(''),text=ref(''),reason=ref(''),password=ref('')
const ipc=computed(()=>(data.value.ipcInstances??[]) as Row[]),clearance=computed(()=>(data.value.clearanceRecords??[]) as Row[]),bindings=computed(()=>(data.value.equipmentUsages??[]) as Row[])
const current=computed(()=>{const rows=clearance.value.filter(r=>String(r.equipmentUsageId??'')===usage.value);return rows[rows.length-1]})
const currentResult=computed(()=>{const rows=(instance.value?.results??[]) as Row[];return rows[rows.length-1]}),definition=computed(()=>(instance.value?.definitionSnapshot??{}) as Row)
let pendingFingerprint='',pendingKey='',pendingBody:Row|null=null,reloadSeq=0
function confirmDiscard(){return !busy.value&&(!action.value||window.confirm(props.kind==='lot'?'离开将放弃未保存的库存冻结操作输入，是否继续？':'离开将放弃未保存的清场或检验输入，是否继续？'))}
defineExpose({confirmDiscard})
onBeforeRouteLeave(()=>props.guardRoutes===false||confirmDiscard())
onBeforeRouteUpdate((to,from)=>props.guardRoutes===false||to.fullPath===from.fullPath||confirmDiscard())
onBeforeUnmount(()=>{++reloadSeq;password.value='';pendingBody=null;pendingFingerprint='';pendingKey=''})
function cancel(){if(confirmDiscard()){action.value='';password.value='';pendingBody=null;pendingFingerprint=''}}
function open(name:string,row?:Row){if(props.kind==='lot'&&(conflict.value||!lotActionAllowed(name)))return;if(!confirmDiscard())return;request.clear();action.value=name;instance.value=row??null;usage.value=bindings.value.length?String(bindings.value[0]?.id):'';outcome.value='PASS';decision.value='APPROVED';disposition.value='CONFIRMED';reason.value='';password.value='';numeric.value='';text.value='';pendingFingerprint='';pendingBody=null}
watch(()=>props.row,(next,previous)=>{
 refreshed.value=null;reloaded.value=false
 if(props.kind==='lot'&&String((next as Row).id)!==String((previous as Row|undefined)?.id)){++reloadSeq;busy.value=false;action.value='';instance.value=null;reason.value='';password.value='';pendingBody=null;pendingFingerprint='';pendingKey='';request.clear()}
})
async function reloadConflict(){
 if(busy.value)return
 const ticket=++reloadSeq,id=String(data.value.id),executionId=data.value.executionUnitId
 password.value='';pendingBody=null;pendingFingerprint='';pendingKey='';reloaded.value=false;error.value='';busy.value=true
 try{
  let latest:Row|undefined
  if(props.kind==='lot')latest=await api<Row>({url:`/wms/material-lots/${id}`})
  else{if(!executionId)throw Error('缺少执行单元引用，请返回执行单元核对');const list=await api<Row[]>({url:`/execution-units/${executionId}/operations`});latest=list.find(r=>String(r.id)===id)}
  if(!latest||String(latest.id)!==id)throw Error(props.kind==='lot'?'当前批次已不可读取':'当前工序已不可读取')
  if(ticket!==reloadSeq||String((props.row as Row).id)!==id)return
  if(props.kind==='operation'&&instance.value){const next=((latest.ipcInstances??[]) as Row[]).find(r=>String(r.id)===String(instance.value?.id));if(!next)throw Error('当前过程检验已不可读取');instance.value=next}
  refreshed.value=latest;reloaded.value=true
 }catch(e){if(ticket===reloadSeq)await request.failure(e)}
 finally{if(ticket===reloadSeq){conflict.value=true;busy.value=false}}
}
function acknowledgeConflict(){if(reloaded.value&&!busy.value){request.clear();reloaded.value=false}}
function facts(row:Row){const {allowedActions,...visible}=row;return visible}
function can(permission:string){return auth.can(permission)&&auth.can('ebr:sign')}
function dateReached(value:unknown){return typeof value==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(value)&&value<=new Date().toISOString().slice(0,10)}
function lotActionAllowed(name:string){
 const action=name.toUpperCase(),actions=data.value.allowedActions
 if(!['FREEZE','UNFREEZE'].includes(action)||!Array.isArray(actions)||!actions.includes(action))return false
 if(action==='UNFREEZE'&&(dateReached(data.value.expiryDate)||dateReached(data.value.retestDate)))return false
 return can('qa:material-inventory:'+name.toLowerCase())
}
const lotActionRestriction=computed(()=>{
 if(props.kind!=='lot'||data.value.inventoryStatus!=='FROZEN')return ''
 if(dateReached(data.value.expiryDate)||dateReached(data.value.retestDate))return '已达到有效期或复验日期，当前批次不能解除冻结。'
 if(data.value.qualityStatus!=='RELEASED')return '当前质量状态未放行，不能解除冻结。'
 if(!can('qa:material-inventory:unfreeze'))return '当前账号不具备解除冻结所需的操作和电子签名权限。'
 if(!lotActionAllowed('unfreeze'))return '当前批次未提供解除冻结操作，请读取最新记录核对。'
 return '解除冻结仍须通过现有质量调查检查；提交时由系统重新核验。'
})
async function save(){if(busy.value||conflict.value)return;if(props.kind==='lot'&&!lotActionAllowed(action.value)){error.value='当前批次不允许本次库存操作，请核对最新状态。';return}busy.value=true;try{
 if(reason.value.length>1000)throw Error('操作原因最多1000字')
 const source=instance.value??data.value,version=Number(source.versionNo),id=String(source.id)
 const body:Row={versionNo:version,reason:reason.value.trim()};let url='',objectType='',objectId=`${id}:${version}`,meaning='APPROVE'
 if(action.value==='freeze'||action.value==='unfreeze'){url=`/material-lots/${id}/${action.value}`;objectType='INVENTORY_DECISION'}
 else if(action.value==='record-clearance'){url=`/operations/${id}/record-clearance`;objectType='CLEARANCE_RECORD';meaning='VERIFY';body.equipmentUsageId=usage.value||null;body.previousRecordId=current.value?String(current.value.id):null;body.outcome=outcome.value}
 else if(action.value==='review-clearance'){if(!current.value)throw Error('请先选择有清场记录的范围');url=`/operations/${id}/review-clearance`;objectType='CLEARANCE_REVIEW';body.clearanceRecordId=String(current.value.id);body.decision=decision.value}
 else if(action.value==='submit-result'){url=`/ipc/${id}/submit-result`;objectType='IPC_RESULT';meaning='VERIFY';body.previousRevisionId=source.currentResultRevisionId?String(source.currentResultRevisionId):null;if(definition.value.resultType==='NUMERIC')body.resultNumeric=numeric.value;else body.resultText=text.value}
 else {if(!currentResult.value)throw Error('当前检验结果不存在');url=`/ipc/${id}/review-result`;objectType='IPC_REVIEW';body.resultRevisionId=String(currentResult.value.id);body.disposition=disposition.value;objectId=`${body.resultRevisionId}:${version}`}
 const fingerprint=JSON.stringify({url,body})
 if(fingerprint!==pendingFingerprint){if(!password.value)throw Error('请输入签名密码');const reauth=await api<{reauthToken:string}>({url:'/auth/reauth',method:'POST',data:{objectType,objectId,recordVersion:version,meaning,credential:password.value}});body.signature={reauthToken:reauth.reauthToken};pendingFingerprint=fingerprint;pendingKey=idempotencyKey();pendingBody=body}
 await api({url,method:'POST',data:pendingBody,headers:{'If-Match':`"${version}"`,'Idempotency-Key':pendingKey}});action.value='';pendingBody=null;pendingFingerprint='';emit('reload')
 }catch(e){await request.failure(e)}finally{busy.value=false;password.value=''}}
</script>
<template>
<a-card :title="kind==='lot'?'库存冻结管理':'清场与过程检验'" class="form-section">
 <a-alert v-if="error" type="error" :message="error" show-icon/><a-alert v-if="conflict" type="warning" message="记录已变化。输入已保留；读取最新记录并核对后再提交。"><template #action><a-button :disabled="busy" @click="reloadConflict">读取最新记录</a-button><a-button :disabled="busy||!reloaded" @click="acknowledgeConflict">确认已核对当前版本</a-button><span v-if="reloaded">当前版本 {{(instance??data).versionNo}}<template v-if="kind==='lot'">；质量状态：{{enumLabels[String(data.qualityStatus)]??data.qualityStatus}}；库存状态：{{enumLabels[String(data.inventoryStatus)]??data.inventoryStatus}}</template></span></template></a-alert>
 <template v-if="kind==='lot'"><IncomingFacts :value="{inventoryDecisions:data.inventoryDecisions??[]}"/><a-space><a-button v-if="lotActionAllowed('freeze')" :disabled="busy||conflict" @click="open('freeze')">冻结库存</a-button><a-button v-if="lotActionAllowed('unfreeze')" :disabled="busy||conflict" @click="open('unfreeze')">解除冻结</a-button></a-space><p v-if="lotActionRestriction" class="section-hint">{{lotActionRestriction}}</p></template>
 <template v-else><IncomingFacts :reference-fields="kind==='operation'?productionReferenceFields:undefined" :value-formatter="kind==='operation'?productionFactValue:undefined" :label-formatter="kind==='operation'?productionFieldLabel:undefined" :value="{clearanceRecords:clearance}"/><a-space v-if="data.clearanceRequired===true&&['PENDING','READY','PAUSED'].includes(String(data.status))"><a-button v-if="can('mes:clearance:record')" @click="open('record-clearance')">记录清场</a-button><a-button v-if="clearance.length&&can('mes:clearance:review')" @click="open('review-clearance')">独立复核清场</a-button></a-space><a-card v-for="item in ipc" :key="String(item.id)" :title="String(item.ipcCode)" class="form-section"><IncomingFacts :reference-fields="kind==='operation'?productionReferenceFields:undefined" :value-formatter="kind==='operation'?productionFactValue:undefined" :label-formatter="kind==='operation'?productionFieldLabel:undefined" :value="facts(item)"/><a-space><a-button v-if="(item.allowedActions as string[]).includes('SUBMIT_RESULT')&&can('qms:ipc:record')" @click="open('submit-result',item)">记录 IPC 结果</a-button><a-button v-if="(item.allowedActions as string[]).includes('REVIEW_RESULT')&&can('qms:ipc:review')" @click="open('review-result',item)">独立复核 IPC</a-button></a-space></a-card></template>
 <form v-if="action" @submit.prevent="save"><a-alert v-if="kind==='lot'&&!lotActionAllowed(action)" type="warning" show-icon message="最新状态不允许本次操作。原因输入已保留，请核对后取消或选择仍允许的操作。"/><div class="master-form">
 <label v-if="action.includes('clearance')"><span class="form-field-label">清场范围</span><select v-model="usage" class="master-native-input" aria-label="清场范围" :disabled="busy"><option v-if="!bindings.length" value="">当前工序</option><option v-for="binding in bindings" :key="String(binding.id)" :value="String(binding.id)">设备 {{binding.equipmentId}} · 绑定 {{binding.id}}</option></select></label>
 <label v-if="action==='record-clearance'"><span class="form-field-label">清场结果</span><select v-model="outcome" class="master-native-input" aria-label="清场结果"><option value="PASS">通过</option><option value="FAIL">不通过</option></select></label>
 <label v-if="action==='review-clearance'"><span class="form-field-label">复核决定</span><select v-model="decision" class="master-native-input" aria-label="清场复核决定"><option value="APPROVED">批准</option><option value="REJECTED">驳回</option></select></label>
 <label v-if="action==='submit-result'&&definition.resultType==='NUMERIC'"><span class="form-field-label">原始数值结果</span><input v-model="numeric" class="master-native-input" aria-label="IPC 原始数值结果" required/></label>
 <label v-if="action==='submit-result'&&definition.resultType==='TEXT'"><span class="form-field-label">原始文本结果</span><input v-model="text" class="master-native-input" aria-label="IPC 原始文本结果" maxlength="1000" required/></label>
 <label v-if="action==='review-result'"><span class="form-field-label">结果有效性</span><select v-model="disposition" class="master-native-input" aria-label="IPC 结果有效性"><option value="CONFIRMED">确认原始结果</option><option value="INVALIDATED">批准结果失效</option></select></label>
 <label class="form-full-row"><span class="form-field-label">操作原因（选填）</span><textarea v-model="reason" class="master-native-input" aria-label="操作原因" maxlength="1000"/></label>
 <label><span class="form-field-label">签名密码</span><input v-model="password" type="password" autocomplete="current-password" class="master-native-input" aria-label="签名密码"/></label>
 </div><a-space><a-button type="primary" html-type="submit" :loading="busy" :disabled="conflict||(kind==='lot'&&!lotActionAllowed(action))">签名并提交</a-button><a-button :disabled="busy" @click="cancel">取消</a-button></a-space></form>
</a-card>
</template>
