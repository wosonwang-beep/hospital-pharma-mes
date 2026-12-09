<script setup lang="ts">
import {ref,watch,onBeforeUnmount} from 'vue'
import {api,errorMessage,type Page} from '../../api/http'
import {useAuthStore} from '../../stores/auth'
const props=defineProps<{modelValue?:string;disabled?:boolean;label?:string;all?:boolean}>(),emit=defineEmits<{'update:modelValue':[string];selected:[Record<string,any>];pending:[boolean]}>()
const auth=useAuthStore(),options=ref<Record<string,any>[]>([]),error=ref(''),pendingId=ref<string|null>(null)
let listTicket=0,choiceTicket=0
function setPending(id:string|null){pendingId.value=id;emit('pending',id!==null)}
async function search(keyword=''){
 if(!auth.can('wms:request:view'))return
 const t=++listTicket,id=String(props.modelValue??'')
 try{
  const pages=await Promise.all((props.all?[undefined]:['SUBMITTED','PARTIALLY_ISSUED']).map(status=>api<Page<Record<string,any>>>({url:'/material-requests',params:{status,keyword,size:100}})))
  if(t!==listTicket)return
  const rows=pages.flatMap(p=>p.items);options.value=rows
  if(!keyword&&id&&!rows.some(r=>String(r.id)===id)){
   const row=await api<Record<string,any>>({url:`/material-requests/${id}`})
   if(t===listTicket&&id===String(props.modelValue??''))options.value=[...rows,row]
  }
 }catch(e){if(t===listTicket&&pendingId.value===null)error.value=errorMessage(e)}
}
async function choose(value:unknown){
 const id=String(value??''),t=++choiceTicket;error.value=''
 if(!id){emit('update:modelValue','');setPending(null);return}
 setPending(id)
 try{
  const r=await api<Record<string,any>>({url:`/material-requests/${id}`})
  if(t!==choiceTicket)return
  emit('update:modelValue',id);emit('selected',r)
 }catch(e){if(t===choiceTicket)error.value=errorMessage(e)}
 finally{if(t===choiceTicket)setPending(null)}
}
watch(()=>props.modelValue,()=>{if(pendingId.value!==null){choiceTicket++;setPending(null)};void search()},{immediate:true})
onBeforeUnmount(()=>{listTicket++;choiceTicket++})
</script>
<template><span class="request-picker"><a-select :value="(pendingId??modelValue)||undefined" :loading="pendingId!==null" :aria-label="label||'领料申请'" :disabled="disabled||!auth.can('wms:request:view')" show-search :filter-option="false" allow-clear @search="search" @change="choose"><a-select-option v-for="r in options" :key="r.id" :value="r.id">{{r.requestNo}} · {{r.batchNo}} · {{r.productName}}</a-select-option></a-select><small v-if="error" role="alert">{{error}}</small></span></template>
<style scoped>.request-picker{width:100%;min-width:0}.ant-select{width:100%}small{display:block;color:#b42318}</style>
