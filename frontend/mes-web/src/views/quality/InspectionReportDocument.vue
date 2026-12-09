<script setup lang="ts">
import {computed,ref} from 'vue'
import {groupReportItems,type InspectionReportItemRow} from './inspectionReportModel'

export interface ReportIdentityRow {
 leftLabel: string
 leftValue?: string
 leftKey?: string
 rightLabel?: string
 rightValue?: string
 rightKey?: string
 fullSpan?: boolean
}

const props = withDefaults(defineProps<{
 title: string
 organizationName?: string | null
 reportNo?: string | null
 identityRows: ReportIdentityRow[]
 items: InspectionReportItemRow[]
 conclusionText: string
 conclusionState?: 'PASS' | 'FAIL' | 'PENDING'
 disclaimer?: string
 analystsText?: string
 reviewersText?: string
 emptyText?: string
}>(), {
 organizationName: null,
 reportNo: null,
 conclusionState: 'PENDING',
 disclaimer: '',
 analystsText: '—',
 reviewersText: '—',
 emptyText: '暂无报告项目'
})

const preview = ref(false)
const sections = computed(() => groupReportItems(props.items))
</script>
<!-- UI Template: T3. Frozen 3-column paper-style Inspection Report (DCP-INSPECTION-REPORT-GROUP-WORKSHOP-001). -->
<template>
 <div class="mes-report-shell">
  <div class="mes-report-toolbar">
   <div class="mes-report-toolbar-links"><slot name="toolbar-links"/></div>
   <div class="mes-report-toolbar-actions">
    <a-button :aria-pressed="preview" @click="preview=!preview">{{preview?'返回阅读':'查看纸张版式'}}</a-button>
   </div>
  </div>
  <article class="mes-report-document" :class="{'paper-preview':preview}" aria-labelledby="mes-inspection-report-title">
   <header class="mes-report-heading">
    <h2 id="mes-inspection-report-title">{{title}}</h2>
    <p v-if="organizationName">{{organizationName}}</p>
   </header>
   <p class="mes-report-number">报告书编号：{{reportNo||'—'}}</p>
   <table class="mes-report-identity" aria-label="报告基本信息">
    <tbody>
     <tr v-for="(row,idx) in identityRows" :key="idx">
      <th scope="row">{{row.leftLabel}}</th>
      <td :colspan="row.fullSpan?3:1">
       <slot v-if="row.leftKey" :name="`cell-${row.leftKey}`">{{row.leftValue||'—'}}</slot>
       <template v-else>{{row.leftValue||'—'}}</template>
      </td>
      <template v-if="!row.fullSpan">
       <th scope="row">{{row.rightLabel||''}}</th>
       <td>
        <slot v-if="row.rightKey" :name="`cell-${row.rightKey}`">{{row.rightValue||'—'}}</slot>
        <template v-else>{{row.rightValue||'—'}}</template>
       </td>
      </template>
     </tr>
    </tbody>
   </table>
   <table class="mes-report-results" aria-label="检验项目、标准规定和检验结果">
    <colgroup><col class="mes-report-col-item"/><col class="mes-report-col-standard"/><col class="mes-report-col-result"/></colgroup>
    <thead><tr><th scope="col">检验项目</th><th scope="col">标准规定</th><th scope="col">检验结果</th></tr></thead>
    <tbody v-if="!sections.length"><tr><td colspan="3" class="mes-report-empty">{{emptyText}}</td></tr></tbody>
    <tbody v-for="(section,sIdx) in sections" :key="section.name??`ungrouped-${sIdx}`">
     <tr v-if="section.name" class="mes-report-group-heading"><th colspan="3" scope="rowgroup">【{{section.name}}】</th></tr>
     <tr v-for="item in section.items" :key="item.id">
      <th scope="row">{{item.name}}</th>
      <td>{{item.standard}}</td>
      <td>
       <span>{{item.result}}</span>
       <span v-if="item.conclusion==='FAIL'" class="mes-report-item-conclusion is-fail">（不符合规定）</span>
      </td>
     </tr>
    </tbody>
   </table>
   <footer class="mes-report-footer">
    <p class="mes-report-conclusion" :class="{'is-pass':conclusionState==='PASS','is-fail':conclusionState==='FAIL'}">
     <strong>结论：</strong><span class="mes-report-verdict">{{conclusionText}}</span>
    </p>
    <p v-if="disclaimer" class="mes-report-disclaimer">{{disclaimer}}</p>
    <div class="mes-report-signers">
     <span>检验者：<span class="mes-report-signer-value">{{analystsText||'—'}}</span></span>
     <span>复核者：<span class="mes-report-signer-value">{{reviewersText||'—'}}</span></span>
    </div>
   </footer>
  </article>
 </div>
</template>
<style scoped src="./inspectionReportDocument.css"></style>
