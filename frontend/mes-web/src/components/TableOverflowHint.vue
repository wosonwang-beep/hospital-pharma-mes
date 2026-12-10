<script setup lang="ts">
import {ref,onMounted,onBeforeUnmount} from 'vue'
const props=withDefaults(defineProps<{enabled?:boolean;message?:string}>(),{enabled:true,message:'左右滚动可查看其余列，操作列固定在右侧。'})
const host=ref<HTMLElement>(),overflow=ref(false)
let resize:ResizeObserver|undefined,mutation:MutationObserver|undefined,scroller:HTMLElement|null=null
const owned=new Set<string>()
function restore(){if(scroller)for(const key of owned)scroller.removeAttribute(key);owned.clear()}
function measure(){
 const next=host.value?.querySelector<HTMLElement>('.ant-table-content, .ant-table-body')??null
 if(next!==scroller){restore();if(scroller)resize?.unobserve(scroller);scroller=next;if(next)resize?.observe(next)}
 overflow.value=props.enabled&&!!scroller&&scroller.scrollWidth>scroller.clientWidth+1
 if(overflow.value&&scroller){for(const [key,value] of [['tabindex','0'],['aria-label','数据表格，可使用左右方向键滚动']])if(!scroller.hasAttribute(key!)){scroller.setAttribute(key!,value!);owned.add(key!)}}
 else restore()
}
onMounted(()=>{if(typeof ResizeObserver!=='undefined'){resize=new ResizeObserver(measure);if(host.value)resize.observe(host.value)}if(typeof MutationObserver!=='undefined'){mutation=new MutationObserver(measure);if(host.value)mutation.observe(host.value,{childList:true,subtree:true})}measure()})
onBeforeUnmount(()=>{resize?.disconnect();mutation?.disconnect();restore()})
</script>
<template><div ref="host" class="table-overflow-region"><p v-if="overflow" class="table-overflow-hint">{{message}}</p><slot/></div></template>
<style scoped>.table-overflow-region{min-width:0}.table-overflow-hint{margin:0 0 8px;color:var(--mes-text-secondary,#596778);font-size:12px}.table-overflow-region :deep([tabindex="0"]:focus-visible){outline:2px solid var(--mes-primary,#1668dc);outline-offset:-2px}</style>
