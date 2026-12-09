import type {IncomingRow} from './incomingModel'
import {rows,selectFacts} from './incomingDetailModel'

/** Only API identifiers may form reference URLs. Never reinterpret signed evidence. */
export function incomingReferenceId(value:unknown):string|null {
 if(typeof value==='number')return Number.isSafeInteger(value)&&value>0?String(value):null
 return typeof value==='string'&&/^[1-9][0-9]*$/.test(value)?value:null
}
export function incomingReferenceSource(key:string,row:IncomingRow):IncomingRow {
 if(key==='inspectionRequestId')return selectFacts(row,['materialLotId','qcSpecificationVersionId','receiptId'])
 if(key==='sampleId')return selectFacts(row,['samplingTaskId','unitId'])
 if(key==='samplingTaskId')return {...selectFacts(row,['plannedUnitId']),details:rows(row.details).map(detail=>selectFacts(detail,['unitId']))}
 if(key==='receiptId')return {items:rows(row.items).map(item=>selectFacts(item,['unitId']))}
 return {}
}
