<script setup lang="ts">
import {computed} from 'vue'
const props=defineProps<{value:string;linked?:boolean}>()
const emit=defineEmits<{open:[]}>()
// Match the existing IncomingDetailView document-number presentation.
const long=computed(()=>props.value.length>26)
const prefix=computed(()=>long.value?props.value.slice(0,14):props.value)
</script>
<template>
 <div class="reference-identifier" :class="{'is-long':long}">
  <a-button v-if="linked" type="link" :title="value" :aria-label="value" @click="emit('open')"><span class="identifier-short"><span class="identifier-prefix">{{prefix}}</span><span v-if="long" class="identifier-tail">…{{value.slice(-6)}}</span></span></a-button>
  <strong v-else :title="value" class="identifier-short"><span class="identifier-prefix">{{prefix}}</span><span v-if="long" class="identifier-tail">…{{value.slice(-6)}}</span></strong>
  <details v-if="long" :key="value"><summary>完整编号</summary><span class="full-identifier">{{value}}</span></details>
 </div>
</template>
<style scoped>
.reference-identifier{min-width:0;max-width:100%}
.reference-identifier :deep(.ant-btn){width:100%;max-width:100%;height:auto;padding:0;white-space:normal;text-align:left;font-weight:600;justify-content:flex-start}
.reference-identifier .identifier-short{display:inline-flex;max-width:100%;min-width:0;white-space:normal}
.identifier-prefix{min-width:0;overflow-wrap:anywhere}
.is-long .identifier-prefix{overflow:hidden;white-space:nowrap}
.identifier-tail{flex:none;white-space:nowrap}
.reference-identifier :deep(.ant-btn>span),strong,.full-identifier{overflow-wrap:anywhere;min-width:0}
strong{font-size:13px;font-weight:600}
details{margin-top:4px;font-size:12px;color:var(--mes-ui-secondary,#66758a)}
summary{cursor:pointer;min-height:24px;line-height:24px;width:fit-content}
summary:focus-visible{outline:2px solid var(--mes-ui-primary,#1668dc);outline-offset:2px}
.full-identifier{display:block;margin-top:4px;color:var(--mes-ui-text,#24344e);user-select:text;font-size:13px;font-weight:400}
@media(max-width:767px){.reference-identifier :deep(.ant-btn){min-height:44px}summary{min-height:44px;line-height:44px}}
</style>
