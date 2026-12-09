import type {IncomingRow} from './incomingModel'
import {inspectionIdentityFacts,type ReferenceMap} from './inspectionIdentityFacts'
import {businessQuantity} from '../../utils/businessNumber'

/** Display adapter: preserve source facts and distinguish calendar dates from instants. */
export function beijingDate(value:unknown,fallback='未记录'):string {
 if(value===null||value===undefined||value==='')return fallback
 const raw=String(value)
 if(/^\d{4}-\d{2}-\d{2}$/.test(raw))return raw
 // Do not guess a timezone for an ambiguous source string.
 if(!/(Z|[+-]\d{2}:?\d{2})$/i.test(raw))return raw
 const instant=new Date(raw)
 if(Number.isNaN(instant.getTime()))return raw
 return new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit'}).format(instant)
}
export function inspectionIdentityPresentation(record:IncomingRow,request:IncomingRow|undefined,lot:IncomingRow|undefined,refs:ReferenceMap){
 const sample=refs[`sampleId:${record.sampleId}`]?.row
 return inspectionIdentityFacts(record,request,lot,refs).map(fact=>{
  if(fact.source==='qms_sample.sampled_at')return {...fact,label:'取样日期（北京时间）',value:beijingDate(sample?.sampledAt)}
  if(fact.source==='qms_inspection_task.started_at')return {...fact,label:'检验日期（北京时间）',value:beijingDate(record.startedAt,'未开始')}
  if(['物料批量','计划取样量','实际总取样量','本任务检验样量'].includes(fact.label))return {...fact,value:fact.value.replace(/(^| \/ )(\d+(?:\.\d+)?)(?= )/g,(_all,prefix:string,number:string)=>prefix+businessQuantity(number))}
  return fact
 })
}
