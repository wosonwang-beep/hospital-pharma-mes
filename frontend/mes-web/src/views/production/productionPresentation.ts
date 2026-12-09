import {display,label} from '../quality/incomingModel'

export function productionTime(value: unknown): string {
  if(value==null||value==='')return '—'
  const raw=String(value)
  // A date-only value is not an instant and must not be shifted.
  if(/^\d{4}-\d{2}-\d{2}$/.test(raw))return raw
  const time=new Date(raw)
  return Number.isNaN(time.getTime())?raw:new Intl.DateTimeFormat('zh-CN',{timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false}).format(time)
}
export const productionReferenceFields:Record<string,string>={
  unitId:'unitId',baseUnitId:'unitId',sourceUnitId:'unitId',targetUnitId:'unitId',materialId:'materialId',materialLotId:'materialLotId',
  weighedBy:'userId',verifiedBy:'userId',chargedBy:'userId',operatorId:'userId',performedBy:'userId',reviewedBy:'userId',createdBy:'userId',updatedBy:'userId',actorId:'userId',userId:'userId',calculatedBy:'userId',
}
export function productionFieldLabel(key:string){return ({recipeItemId:'处方明细',prescriptionItemId:'生产处方明细',previousRecordId:'前序记录',previousRevisionId:'前序修订'} as Record<string,string>)[key]??label(key)}
export function productionFactValue(key:string,value:unknown){return key.endsWith('At')?productionTime(value):display(value)}
