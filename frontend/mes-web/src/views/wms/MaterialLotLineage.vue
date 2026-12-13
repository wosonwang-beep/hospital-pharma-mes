<script setup lang="ts">
import {computed,ref,watch,onBeforeUnmount} from 'vue'
import {useRouter} from 'vue-router'
import {api,errorMessage} from '../../api/http'
import {useAuthStore} from '../../stores/auth'
import {display} from '../quality/incomingModel'
import {InboxOutlined,FileSearchOutlined,ExperimentOutlined,ScheduleOutlined,FileTextOutlined,SafetyCertificateOutlined,CheckOutlined,ArrowRightOutlined,ClockCircleOutlined} from '@ant-design/icons-vue'
interface Node {type:string;id:string;label:string;status?:string|null;revision?:number|null}
interface Edge {sourceType:string;sourceId:string;targetType:string;targetId:string;relation:string}
const props=defineProps<{lotId:string;types:string[];overview?:boolean;timelineTarget?:string;refreshKey?:number}>(),auth=useAuthStore(),router=useRouter()
const emit=defineEmits<{receiving:[value:Record<string,unknown>]}>()
const stages=[{type:'RECEIPT',title:'原辅料收货',icon:InboxOutlined},{type:'INSPECTION_REQUEST',title:'请验单',icon:FileSearchOutlined},{type:'SAMPLING_TASK',title:'取样记录',icon:ExperimentOutlined},{type:'INSPECTION_TASK',title:'检验记录',icon:ScheduleOutlined},{type:'REPORT',title:'检验报告',icon:FileTextOutlined},{type:'RELEASE_DECISION',title:'物料放行',icon:SafetyCertificateOutlined}]
function related(type:string){return graph.value.nodes.filter(n=>n.type===type)}
function nodeStatus(n:Node){return n.status||(sources.value[n.type+':'+n.id]?.recordStatus as string|undefined)||null}
function finished(type:string){const nodes=related(type);return nodes.length>0&&nodes.every(n=>['COMPLETED','APPROVED','RELEASED','QC_PASSED','QC_FAILED','PASS','FAIL','REJECTED'].includes(String(nodeStatus(n))))}
function color(status:unknown){return ['COMPLETED','APPROVED','RELEASED','QC_PASSED','PASS'].includes(String(status))?'green':['QC_FAILED','FAIL','REJECTED'].includes(String(status))?'red':'blue'}
const sources=ref<Record<string,Record<string,unknown>>>({})
const graph=ref<{nodes:Node[];edges:Edge[]}>({nodes:[],edges:[]}),busy=ref(false),error=ref('')
let request=0
onBeforeUnmount(()=>{++request})
async function load(){const ticket=++request;graph.value={nodes:[],edges:[]};sources.value={};error.value='';busy.value=false;if(!auth.can('trace:view'))return;busy.value=true;try{const result=await api<{nodes:Node[];edges:Edge[]}>({url:'/trace',params:{materialLotId:props.lotId}});if(ticket===request){graph.value=result;sources.value={};await Promise.all(result.nodes.map(async n=>{const d=destinations[n.type];if(!d||!auth.can(d.permission)||(n.type==='EXECUTION_UNIT'&&!auth.can('mes:execution:view')))return;try{const r=await api<Record<string,unknown>>({url:`${n.type==='MAIN_BATCH'?'/main-batches':n.type==='EXECUTION_UNIT'?'/execution-units':d.path}/${n.id}`});if(ticket===request){sources.value[n.type+':'+n.id]=r;if(n.type==='RECEIPT')emit('receiving',r)}}catch{/* Source links and trace labels remain truthful if the read is unavailable. */}}));if(props.overview&&auth.can('qa:material-release:view')&&result.nodes.some(n=>n.type==='RELEASE_DECISION')){try{const review=await api<{decisions?:Record<string,unknown>[]}>({url:`/qa/material-lots/${props.lotId}/release-review`});if(ticket===request)for(const decision of review.decisions??[])sources.value['RELEASE_DECISION:'+String(decision.id)]=decision}catch{/* Do not invent a release date when the authorized source cannot be read. */}}}}catch(e){if(ticket===request)error.value=errorMessage(e)}finally{if(ticket===request)busy.value=false}}
const rows=computed(()=>graph.value.nodes.filter(n=>props.types.includes(n.type)))
const destinations:Record<string,{path:string;permission:string}>={RECEIPT:{path:'/wms/receipts',permission:'wms:receipt:view'},INSPECTION_REQUEST:{path:'/quality/inspection-requests',permission:'qms:inspection-request:view'},SAMPLING_TASK:{path:'/quality/sampling-tasks',permission:'qms:sampling:view'},SAMPLE:{path:'/quality/samples',permission:'qms:test:view'},INSPECTION_TASK:{path:'/quality/inspection-tasks',permission:'qms:test:view'},REPORT:{path:'/quality/inspection-reports',permission:'qms:report:view'},INVESTIGATION:{path:'/deviations',permission:'qms:deviation:view'},MAIN_BATCH:{path:'/production/batches',permission:'production:batch:view'},EXECUTION_UNIT:{path:'/mes/execution',permission:'mes:operation:view'}}
function destination(n:Node,visited=new Set<string>()):string|undefined{
 const key=n.type+':'+n.id;if(visited.has(key))return;visited.add(key)
 const direct=destinations[n.type];if(direct)return auth.can(direct.permission)?`${direct.path}/${n.id}`:undefined
 if(n.type==='RELEASE_DECISION')return auth.can('qa:material-release:view')?`/qa/material-lots/${props.lotId}/review`:undefined
 if(n.type==='SIGNATURE'){
  const edges=graph.value.edges.filter(e=>e.targetType==='SIGNATURE'&&e.targetId===n.id&&['SIGNED_EVIDENCE','VERIFIED_BY_SIGNATURE'].includes(e.relation))
  for(const edge of edges){const parent=graph.value.nodes.find(p=>p.type===edge.sourceType&&p.id===edge.sourceId);if(parent){const path=destination(parent,new Set(visited));if(path)return path}}
  return
 }
 const parentTypes:Record<string,string>={RECEIPT_ITEM:'RECEIPT',SAMPLING_DETAIL:'SAMPLING_TASK',INSPECTION_ITEM:'INSPECTION_TASK',TEST_EXECUTION:'INSPECTION_ITEM',RESULT_REVISION:'TEST_EXECUTION',OPERATION:'EXECUTION_UNIT',CHARGE:'OPERATION',WEIGHING:'CHARGE'}
 const parentType=parentTypes[n.type];if(!parentType)return
 const edge=graph.value.edges.find(e=>e.targetType===n.type&&e.targetId===n.id&&e.sourceType===parentType)
 if(n.type==='RECEIPT_ITEM'){const receipt=graph.value.edges.find(e=>e.sourceType===n.type&&e.sourceId===n.id&&e.targetType==='RECEIPT');if(receipt){const node=graph.value.nodes.find(p=>p.type==='RECEIPT'&&p.id===receipt.targetId);if(node)return destination(node,visited)}}
 if(edge){const parent=graph.value.nodes.find(p=>p.type===edge.sourceType&&p.id===edge.sourceId);if(parent)return destination(parent,visited)}
}
function sourceTime(n:Node){const r=sources.value[n.type+':'+n.id];const keys:Record<string,string[]>= {RECEIPT:['receivedAt'],INSPECTION_REQUEST:['submittedAt'],SAMPLING_TASK:['completedAt'],INSPECTION_TASK:['reviewedAt','submittedAt'],REPORT:['approvedAt'],RELEASE_DECISION:['decisionAt']};const v=keys[n.type]?.map(k=>r?.[k]).find(Boolean);if(!v)return '';const d=new Date(String(v));if(Number.isNaN(d.getTime()))return String(v);const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false}).formatToParts(d);const g=(t:string)=>parts.find(p=>p.type===t)?.value??'';return `${g('year')}-${g('month')}-${g('day')} ${g('hour')}:${g('minute')}`}
const names:Record<string,string>={RECEIPT:'收货记录',RECEIPT_ITEM:'收货明细',INSPECTION_REQUEST:'请验单',SAMPLING_TASK:'取样记录',SAMPLING_DETAIL:'取样明细',SAMPLE:'样品',INSPECTION_TASK:'检验记录',INSPECTION_ITEM:'检验项目',TEST_EXECUTION:'检验执行',RESULT_REVISION:'检验结果修订',REPORT:'检验报告',RELEASE_DECISION:'物料放行决定',INVESTIGATION:'质量调查',MAIN_BATCH:'生产指令',EXECUTION_UNIT:'执行单元',OPERATION:'工序',CHARGE:'投料记录',WEIGHING:'称量记录',SIGNATURE:'电子签名',INVENTORY_DECISION:'库存控制决定',MATERIAL_LOT:'物料批次'}
function description(n:Node){
 const r=sources.value[n.type+':'+n.id],business=r?.receiptNo??r?.requestNo??r?.samplingTaskNo??r?.inspectionTaskNo??r?.reportNo??r?.batchNo??r?.executionNo
 if(business)return String(business)
 const name=names[n.type];if(!name)return n.label
 const aliases:Record<string,string[]>={EXECUTION_UNIT:['Execution'],SIGNATURE:['Verification signature','Signature']}
 const prefixes=[n.type,n.type.replace(/_/g,' '),...(aliases[n.type]??[])]
 const prefix=prefixes.find(p=>n.label.toLowerCase()===p.toLowerCase()||n.label.toLowerCase().startsWith(p.toLowerCase()+' '))
 if(!prefix)return n.label
 const suffix=n.label.slice(prefix.length),conclusion=suffix.match(/^ (\d+) (PASS|FAIL|INVALID|INCONCLUSIVE) \(effective (PASS|FAIL|INVALID|INCONCLUSIVE|null)?\)$/)
 if(conclusion)return name+' '+conclusion[1]+' · 原始结论：'+display(conclusion[2])+' · 有效结论：'+(!conclusion[3]||conclusion[3]==='null'?'未提供':display(conclusion[3]))
 return name+suffix
}
function sourceContext(n:Node){
 if(n.type==='INVENTORY_DECISION')return '来源：本批次库存流转中的库存冻结管理'
 const parentTypes:Record<string,string>={OPERATION:'EXECUTION_UNIT',CHARGE:'OPERATION',WEIGHING:'CHARGE'}
 const edge=graph.value.edges.find(e=>e.targetType===n.type&&e.targetId===n.id&&(n.type==='SIGNATURE'?['SIGNED_EVIDENCE','VERIFIED_BY_SIGNATURE'].includes(e.relation):e.sourceType===parentTypes[n.type]))
 if(!edge)return ''
 const source=graph.value.nodes.find(p=>p.type===edge.sourceType&&p.id===edge.sourceId)
 if(!source)return ''
 return '来源：'+description(source)+(source.type==='INVENTORY_DECISION'?'（本页库存流转）':'')
}
watch(()=>[props.lotId,props.refreshKey],()=>void load(),{immediate:true})
</script>
<!-- Read-only T4 subordinate view: existing trace graph is the sole lineage source. -->
<template><section class="lot-lineage">
 <a-alert v-if="!auth.can('trace:view')" type="warning" message="完整关联记录需要追溯查询权限，请联系管理员。" show-icon/>
 <a-alert v-else-if="error" type="error" :message="error" show-icon><template #action><a-button @click="load">重试</a-button></template></a-alert>
 <a-table v-else-if="!overview" :loading="busy" :data-source="rows" :pagination="false" :scroll="{x:600}" :row-key="(n:Node)=>n.type+':'+n.id" :columns="[{title:'记录类型',key:'type'},{title:'来源说明',dataIndex:'label'},{title:'状态',key:'status'},{title:'操作',key:'actions'}]">
  <template #bodyCell="{column,record}"><span v-if="column.dataIndex==='label'">{{description(record)}}<small v-if="sourceContext(record)" class="lineage-source">{{sourceContext(record)}}</small></span><span v-else-if="column.key==='type'">{{names[record.type]??record.type}}</span><span v-else-if="column.key==='status'">{{display(nodeStatus(record))}}</span><template v-else-if="column.key==='actions'"><a-button v-if="destination(record)" type="link" @click="router.push(destination(record)!)">查看来源记录</a-button><span v-else>—</span></template></template>
  <template #emptyText><span>暂无关联记录</span></template>
 </a-table>
 <a-spin v-if="overview&&busy"/>
 <template v-if="overview&&auth.can('trace:view')&&!error"><Teleport :to="timelineTarget??'body'" :disabled="!timelineTarget"><nav class="quality-chain" aria-label="来料质量关联链"><section v-for="(stage,index) in stages" :key="stage.type"><span class="chain-marker" :class="{'has-record':finished(stage.type)}"><CheckOutlined v-if="finished(stage.type)"/><ClockCircleOutlined v-else/></span><div><strong>{{stage.title.replace('原辅料收货','收货').replace('请验单','请验').replace('取样记录','取样').replace('检验记录','检验')}}</strong><small>{{related(stage.type).length?(sourceTime(related(stage.type)[0]!).slice(0,10)||'日期未提供'):'暂无记录'}}</small></div><span v-if="index<stages.length-1" class="chain-connector"><ArrowRightOutlined/></span></section></nav></Teleport><div class="flow-cards"><article v-for="(stage,index) in stages" :key="stage.type" :class="'stage-'+index"><header><component :is="stage.icon"/><h3>{{index+1}}. {{stage.title}}</h3></header><div class="stage-records"><p v-if="!related(stage.type).length">暂无关联记录</p><section v-for="node in related(stage.type)" :key="node.id"><small>单据编号</small><strong>{{description(node)}}</strong><small class="record-time" :title="sourceTime(node)">{{sourceTime(node)?sourceTime(node).slice(0,16):'日期未提供'}}</small><a-tag v-if="nodeStatus(node)" :color="color(nodeStatus(node))">{{display(nodeStatus(node))}}</a-tag><span v-else class="unknown-state">来源未提供状态</span><a-button v-if="destination(node)" @click="router.push(destination(node)!)">查看详情 →</a-button><p v-else class="unknown-state">无来源页面读取权限</p></section></div></article></div></template>
 <p class="section-hint">仅聚合已有追溯记录；受控操作请进入对应业务页面。</p>
</section></template>
<style scoped>
.lineage-source{display:block;margin-top:4px;color:var(--mes-ui-secondary);font-size:12px}
.quality-chain{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:16px;padding:16px 0 20px}.quality-chain>section{display:flex;gap:10px;align-items:center;min-width:0}.quality-chain .anticon{font-size:22px;color:#1677ff}.quality-chain strong{font-size:13px}.quality-chain small{display:block;font-size:12px;color:#66758a;margin-top:6px}.flow-cards{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:12px}.flow-cards article{border:1px solid #e8edf3;border-radius:8px;overflow:hidden;min-width:0}.flow-cards header{padding:16px 12px;background:#edf5ff}.flow-cards header>.anticon{font-size:26px;color:#1677ff}.flow-cards h3{font-size:13px;margin:12px 0 0}.stage-1 header,.stage-5 header{background:#effaf3}.stage-2 header{background:#fff8eb}.stage-3 header{background:#f5efff}.stage-records{padding:12px}.stage-records section+section{border-top:1px solid #e8edf3;margin-top:12px;padding-top:12px}.stage-records small,.unknown-state{font-size:12px;color:#66758a}.stage-records strong{display:block;overflow-wrap:anywhere;font-size:13px;margin:6px 0 12px}.stage-records .ant-tag{margin-bottom:8px}.stage-records .ant-btn{width:100%;font-size:12px}.stage-records p{font-size:12px;color:#66758a}@media(max-width:1150px){.flow-cards{grid-template-columns:repeat(3,minmax(0,1fr))}.quality-chain{grid-template-columns:repeat(3,minmax(0,1fr))}}@media(max-width:767px){.flow-cards,.quality-chain{grid-template-columns:repeat(2,minmax(0,1fr))}}.section-hint{margin:12px 0 0;color:var(--mes-ui-secondary);font-size:12px}

@media(min-width:1000px){.quality-chain{grid-template-columns:repeat(6,minmax(0,1fr));gap:8px;padding:20px 0 0}.quality-chain>section{position:relative;gap:8px;align-items:flex-start}.quality-chain .chain-marker{display:flex;align-items:center;justify-content:center;width:26px;height:26px;flex:0 0 26px;border-radius:50%;background:#eef2f6;color:#7c899b}.quality-chain .chain-marker.has-record{background:var(--mes-ui-primary,#1677ff);color:white}.chain-marker .anticon{font-size:14px;color:inherit}.quality-chain small{margin:8px 0 0;font-size:12px}.quality-chain .chain-arrow{font-size:22px;flex:1;margin:2px 8px 0;color:#1677ff}.flow-cards{gap:12px}.flow-cards header{padding:12px}.flow-cards header>.anticon{padding:8px;border-radius:8px;background:#e0efff;font-size:23px}.stage-1 header>.anticon,.stage-5 header>.anticon{color:#169c53;background:#ddf6e8}.stage-2 header>.anticon{color:#d68b22;background:#ffedcf}.stage-3 header>.anticon{color:#8753cf;background:#eadfff}.flow-cards h3{margin-top:8px}.stage-records{padding:10px 12px}.stage-records strong{margin:4px 0 6px;font-size:12px}.record-time{display:block;margin-bottom:8px}.stage-records .ant-btn{height:30px;background:#f4f8ff;color:#1677ff;border-color:#e5edf8}.stage-records .ant-tag{border:0}.section-hint{margin-top:8px}}


@media(min-width:1000px){.quality-chain .chain-arrow{margin-left:0;margin-right:4px;font-size:20px}.quality-chain{gap:4px}.quality-chain>section{gap:6px}.quality-chain strong{font-size:12px}.flow-cards h3{font-weight:600}.stage-records section{display:flex;flex-direction:column;min-height:126px}.stage-records .ant-btn{margin-top:auto}.record-time{font-variant-numeric:tabular-nums}.stage-records .ant-tag{align-self:flex-start}}

@media(min-width:1000px){
.quality-chain{column-gap:4px;padding-top:20px}
.quality-chain>section{min-height:54px;gap:8px}
.quality-chain strong{display:block;line-height:26px;white-space:nowrap}
.quality-chain small{position:absolute;left:0;top:30px;margin:0;white-space:nowrap;line-height:20px}
.quality-chain .chain-marker{width:26px;height:26px;flex-basis:26px}
.chain-connector{position:relative;flex:1;min-width:18px;margin:13px 8px 0 4px;border-top:2px solid #1677ff}
.chain-connector>.anticon{position:absolute;right:-3px;top:-8px;font-size:14px;color:#1677ff}
}
</style>
