<script setup lang="ts">
import {ref,watch,onBeforeUnmount} from 'vue'
import {api,errorMessage,type Page} from '../../api/http'
import {useAuthStore} from '../../stores/auth'
const props=defineProps<{modelValue?:string;disabled?:boolean;label?:string;all?:boolean;beforeChange?:(id:string)=>boolean}>(),emit=defineEmits<{'update:modelValue':[string];selected:[Record<string,any>];pending:[boolean]}>()
const auth=useAuthStore(),options=ref<Record<string,any>[]>([]),error=ref(''),pendingId=ref<string|null>(null)
let listTicket=0,choiceTicket=0
function setPending(id:string|null){pendingId.value=id;emit('pending',id!==null)}
async function search(keyword=''){
 if(!auth.can('wms:request:view'))return
 const t=++listTicket,id=String(props.modelValue??'')
 try{
  const pages=await Promise.all((props.all?[undefined]:['SUBMITTED','PARTIALLY_ISSUED']).map(async status=>{
   const rows:Record<string,any>[]=[];let page=0,total=0
   do{
    const result=await api<Page<Record<string,any>>>({url:'/material-requests',params:{status,keyword,page:page++,size:100}})
    if(t!==listTicket)return []
    const next=result.items??[];rows.push(...next);total=result.total??rows.length
    if(!next.length&&rows.length<total)throw Error('领料申请列表未完整读取，请重试')
   }while(rows.length<total)
   return rows
  }))
  if(t!==listTicket)return
  const rows=pages.flat();options.value=rows;error.value=''
  if(!keyword&&id&&!rows.some(r=>String(r.id)===id)){
   const row=await api<Record<string,any>>({url:'/material-requests/'+id})
   if(t===listTicket&&id===String(props.modelValue??''))options.value=[...rows,row]
  }
 }catch(e){if(t===listTicket&&pendingId.value===null)error.value=errorMessage(e)}
}
async function choose(value:unknown){
 const id=String(value??'')
 if(id!==String(props.modelValue??'')&&props.beforeChange&&!props.beforeChange(id))return
 const t=++choiceTicket;error.value=''
 if(!id){emit('update:modelValue','');setPending(null);return}
 setPending(id)
 try{
  const r=await api<Record<string,any>>({url:'/material-requests/'+id})
  if(t!==choiceTicket)return
  if(!props.all&&r.status&&!['SUBMITTED','PARTIALLY_ISSUED'].includes(String(r.status)))throw Error('该申请已不可配批，请重新选择已提交或部分出库的申请')
  emit('update:modelValue',id);emit('selected',r)
 }catch(e){if(t===choiceTicket)error.value=errorMessage(e)}
 finally{if(t===choiceTicket)setPending(null)}
}
watch(()=>props.modelValue,()=>{if(pendingId.value!==null){choiceTicket++;setPending(null)};void search()},{immediate:true})
onBeforeUnmount(()=>{listTicket++;choiceTicket++})
</script>
<template><span class="request-picker"><a-select :value="(pendingId??modelValue)||undefined" :loading="pendingId!==null" :aria-label="label||'领料申请'" :disabled="disabled||!auth.can('wms:request:view')" show-search :filter-option="false" allow-clear @search="search" @change="choose"><a-select-option v-for="r in options" :key="r.id" :value="r.id" :disabled="!all&&r.status&&!['SUBMITTED','PARTIALLY_ISSUED'].includes(r.status)">{{r.requestNo}} · {{r.batchNo}} · {{r.productName}}</a-select-option></a-select><small v-if="error" role="alert">{{error}}</small></span></template>
<style scoped>.request-picker{width:100%;min-width:0}.ant-select{width:100%}small{display:block;color:var(--ant-color-error,#b42318)}</style>
