<script setup lang="ts">
import {computed,ref,watch,nextTick} from 'vue'
import {onBeforeRouteLeave,onBeforeRouteUpdate} from 'vue-router'
import {api} from '../../api/http'
import {useControlledRequest} from '../../api/controlled'
import {schemas,commandBody,initial,type IncomingRow} from './incomingModel'
import {validateExpression} from './productionQualityModel'
import IncomingFormFields from './IncomingFormFields.vue'
const props=defineProps<{schemaName:string;url:string;method?:string;source:IncomingRow;initialValue?:IncomingRow;signatureTarget?:{objectType:string;objectId:string;meaning:string};lockedFields?:string[];hiddenFields?:string[];reload?:()=>Promise<void>;allowed?:boolean}>()
const emit=defineEmits<{saved:[IncomingRow];cancel:[]}>()
const request=useControlledRequest(),{busy,error,conflict}=request,form=ref<IncomingRow>({}),signatureOpen=ref(false),password=ref('')
const schema=computed(()=>{const s=schemas[props.schemaName]!;const properties={...s.properties};delete properties.signature;for(const field of props.hiddenFields??[])delete properties[field];return {...s,properties,required:s.required?.filter(k=>k!=='signature'&&!props.hiddenFields?.includes(k))}})
const reloaded=ref(false)
async function reloadConflict(){if(!props.reload||busy.value)return;password.value='';signatureOpen.value=false;reloaded.value=false;const before=props.source;busy.value=true;try{await props.reload();await nextTick();reloaded.value=props.source!==before&&String(props.source.id)===String(before.id)}catch(e){await request.failure(e)}finally{conflict.value=true;busy.value=false}}
function acknowledgeConflict(){if(!reloaded.value||busy.value)return;form.value.versionNo=props.source.versionNo;for(const key of props.lockedFields??[])if(key in (props.initialValue??{}))form.value[key]=props.initialValue![key];request.clear();reloaded.value=false}
function cancel(){if(busy.value)return;if(JSON.stringify(form.value)!==initialSnapshot&&!window.confirm('取消将放弃未保存输入，是否继续？'))return;password.value='';signatureOpen.value=false;emit('cancel')}
let initialSnapshot='',saved=false
function confirmDiscard(){return !busy.value&&((saved&&!password.value&&!signatureOpen.value)||(JSON.stringify(form.value)===initialSnapshot&&!password.value&&!signatureOpen.value)||window.confirm('离开将放弃未保存的输入，是否继续？'))}
defineExpose({confirmDiscard})
onBeforeRouteLeave(confirmDiscard)
onBeforeRouteUpdate((to,from)=>to.fullPath===from.fullPath||confirmDiscard())
const signed=computed(()=>!!schemas[props.schemaName]?.properties?.signature)
watch(()=>[props.url,props.schemaName],()=>{form.value={...(initial(schema.value) as IncomingRow),...props.initialValue,...('versionNo' in props.source?{versionNo:props.source.versionNo}:{})};initialSnapshot=JSON.stringify(form.value);saved=false;request.clear()},{immediate:true})
let batchLookup=0
watch(()=>form.value.mainBatchId,async id=>{if(!props.schemaName.startsWith('ProductionPlan'))return;const generation=++batchLookup;form.value.qcSpecificationVersionId=props.source.mainBatchId===id?props.initialValue?.qcSpecificationVersionId??'':'';form.value.productId='';if(!id)return;try{const batch=await api<IncomingRow>({url:'/main-batches/'+String(id)});if(generation===batchLookup)form.value.productId=batch.productId}catch(e){if(generation===batchLookup)await request.failure(e)}},{immediate:true})
function body(){const b=commandBody(schema.value,form.value) as IncomingRow;for(const rule of (b.balanceRules??[]) as IncomingRow[]){const f=rule.formulaExpr as IncomingRow;const count={nodes:0};validateExpression(f.expected,1,count);validateExpression(f.actual,1,count)}return b}
function prepare(){if(busy.value||conflict.value||props.allowed===false)return;try{body();if(signed.value){if(!props.signatureTarget)throw Error('缺少签名绑定，请刷新记录');signatureOpen.value=true}else void save()}catch(e){void request.failure(e)}}
async function save(){if(busy.value||conflict.value||props.allowed===false)return;busy.value=true;try{const b=body();if(signed.value){if(!password.value||!props.signatureTarget)throw Error('请输入签名密码');const r=await api<{reauthToken:string}>({url:'/auth/reauth',method:'POST',data:{...props.signatureTarget,recordVersion:props.source.versionNo,credential:password.value}});b.signature={reauthToken:r.reauthToken}}
const result=await request.mutate<IncomingRow>(props.url,props.method??'POST',b,props.source.versionNo as number|undefined);signatureOpen.value=false;saved=true;emit('saved',result)}catch(e){await request.failure(e)}finally{password.value='';busy.value=false}}
</script>
<template><a-alert v-if="error" type="error" :message="error" show-icon/><a-alert v-if="conflict" type="warning" message="记录已变化，输入已保留；核对最新版本后重新签名。"><template v-if="reload" #action><a-button :disabled="busy" @click="reloadConflict">读取最新记录</a-button><a-button :disabled="busy||!reloaded||allowed===false" @click="acknowledgeConflict">确认已核对当前版本</a-button><span v-if="reloaded">当前版本 {{source.versionNo}}</span></template></a-alert><a-alert v-if="allowed===false" type="warning" message="当前记录已不允许此操作，输入保留供核对。"/><form @submit.prevent="prepare"><IncomingFormFields v-model="form" :schema="schema" :context="{...source,...form}" :locked-fields="['versionNo',...(lockedFields??[])]" :disabled="busy"/><a-space class="command-buttons"><a-button html-type="submit" type="primary" :loading="busy" :disabled="conflict||allowed===false">{{signed?'核对并签名':'提交'}}</a-button><a-button :disabled="busy" @click="cancel">取消</a-button></a-space></form><a-modal v-model:open="signatureOpen" title="电子签名确认" @cancel="password=''"><p>请核对操作与原因，签名将绑定当前记录版本。</p><div class="master-form"><label><span class="form-field-label">签名密码</span><input v-model="password" class="master-native-input" type="password" autocomplete="current-password" required aria-label="签名密码" @keydown.enter.prevent="save"/></label></div><template #footer><a-button type="primary" :loading="busy" @click="save">签名并提交</a-button><a-button :disabled="busy" @click="signatureOpen=false;password=''">取消</a-button></template></a-modal></template>
<style scoped>.command-buttons{margin-top:16px}</style>
