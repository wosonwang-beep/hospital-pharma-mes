import {describe,it,expect} from 'vitest'
import {traceDestination,traceSubjectStage,traceTypeNames,type TraceEdge} from './tracePresentation'
const e=(sourceType:string,sourceId:string,targetType:string,targetId:string):TraceEdge=>({sourceType,sourceId,targetType,targetId,relation:'actual'})
describe('actual source navigation',()=>{
 it('opens charge workspace through actual operation/unit without requiring a weighing',()=>{
  const edges=[e('EXECUTION_UNIT','10','OPERATION','20'),e('OPERATION','20','CHARGE','30')]
  expect(traceDestination({type:'CHARGE',id:'30'},edges,p=>['mes:charge:view','mes:charge:create'].includes(p))).toBe('/mes/execution/10/charge')
  expect(traceDestination({type:'CHARGE',id:'30'},edges,p=>['mes:charge:view','mes:operation:view'].includes(p))).toBe('/mes/execution/10')
  expect(traceDestination({type:'CHARGE',id:'30'},[],()=>true)).toBeUndefined()
  expect(traceDestination({type:'CHARGE',id:'30'},edges,()=>false)).toBeUndefined()
 })
 it('resolves immutable return to actual original issue and protects finished source links',()=>{
  const edges=[e('MATERIAL_ISSUE','1','MATERIAL_ISSUE_ITEM','2'),e('MATERIAL_ISSUE_ITEM','2','ISSUE_RETURN','3')]
  expect(traceDestination({type:'ISSUE_RETURN',id:'3'},edges,p=>p==='wms:issue:view')).toBe('/wms/issues/1')
  expect(traceDestination({type:'FINISHED_SHIPMENT',id:'4'},[],()=>false)).toBeUndefined()
  expect(traceDestination({type:'FINISHED_SHIPMENT',id:'4'},[],()=>true)).toBe('/finished/shipments/4')
  expect(traceTypeNames.CHARGE).toBe('投料记录')
 })
})

// Technical graph projections only: no business payload, QC conclusion or signature fixture.
// Schema 2 edges match TraceService.finishedGraph; legacy edges preserve its schema 1 path.
describe('finished subject trace compatibility',()=>{
 const qa={type:'RELEASE_DECISION',id:'690'}
 const ledger={type:'FINISHED_INVENTORY_LEDGER',id:'3'}
 const direct:TraceEdge={...e('MAIN_BATCH','655','RELEASE_DECISION','690'),relation:'QA_DECISION'}
 const movement:TraceEdge={...e('FINISHED_INVENTORY_LEDGER','3','MAIN_BATCH','655'),relation:'PHYSICAL_STOCK_MOVEMENT'}
 it('groups schema 2 QA and stock facts under quality and opens their existing sources',()=>{
  expect(traceSubjectStage(qa,[direct])).toBe('quality')
  expect(traceDestination(qa,[direct],p=>p==='qa:batch-review')).toBe('/qa/batches/655/review')
  expect(traceSubjectStage(ledger,[movement])).toBe('quality')
  expect(traceTypeNames.FINISHED_INVENTORY_LEDGER).toBe('成品库存流水')
  expect(traceDestination(ledger,[movement],p=>p==='wms:inventory:view')).toBe('/finished/inventory/655')
 })
 it('keeps QA and inventory permissions separate without a material-lot fallback for schema 2',()=>{
  expect(traceDestination(qa,[direct],p=>p==='wms:inventory:view')).toBeUndefined()
  expect(traceDestination(ledger,[movement],p=>p==='qa:batch-review')).toBeUndefined()
  expect(traceDestination(qa,[direct],()=>false)).toBeUndefined()
  expect(traceDestination(ledger,[movement],()=>false)).toBeUndefined()
 })
 it('preserves schema 1 finished lot classification, QA navigation and inventory-only fallback',()=>{
  const edges=[e('MAIN_BATCH','655','MATERIAL_LOT','1121'),e('MATERIAL_LOT','1121','RELEASE_DECISION','690')]
  expect(traceSubjectStage({type:'MATERIAL_LOT',id:'1121'},edges)).toBe('finished')
  expect(traceSubjectStage(qa,edges)).toBe('quality')
  expect(traceDestination(qa,edges,p=>p==='qa:batch-review')).toBe('/qa/batches/655/review')
  expect(traceDestination(qa,edges,p=>p==='wms:inventory:view')).toBe('/wms/material-lots/1121')
 })
 it('keeps incoming release decisions in incoming and links the actual material lot',()=>{
  const edges=[e('MATERIAL_LOT','1121','RELEASE_DECISION','690')]
  expect(traceSubjectStage(qa,edges)).toBe('incoming')
  expect(traceSubjectStage({type:'MATERIAL_LOT',id:'1121'},edges)).toBe('incoming')
  expect(traceDestination(qa,edges,p=>p==='wms:inventory:view')).toBe('/wms/material-lots/1121')
  expect(traceDestination(qa,edges,p=>p==='qa:batch-review')).toBeUndefined()
 })
 it('does not invent source routes from missing, reversed or unrelated typed edges',()=>{
  expect(traceDestination(qa,[],()=>true)).toBeUndefined()
  expect(traceDestination(ledger,[],()=>true)).toBeUndefined()
  expect(traceDestination(ledger,[e('MAIN_BATCH','655','FINISHED_INVENTORY_LEDGER','3')],()=>true)).toBeUndefined()
  expect(traceDestination(ledger,[{...movement,relation:'WAREHOUSE_RECEIPT'}],()=>true)).toBeUndefined()
  const unrelated=[e('MAIN_BATCH','655','REPORT','690'),e('INVENTORY_LEDGER','3','MAIN_BATCH','655')]
  expect(traceSubjectStage(qa,unrelated)).toBe('incoming')
  expect(traceDestination(qa,unrelated,()=>true)).toBeUndefined()
  expect(traceDestination(ledger,unrelated,()=>true)).toBeUndefined()
 })
 it('classifies shared sample and result types by incoming evidence rather than their type alone',()=>{
  const edges=[e('SAMPLING_DETAIL','712','SAMPLE','1419'),e('TEST_EXECUTION','702','RESULT_REVISION','816')]
  expect(traceSubjectStage({type:'SAMPLE',id:'1419'},edges)).toBe('incoming')
  expect(traceSubjectStage({type:'RESULT_REVISION',id:'816'},edges)).toBe('incoming')
  expect(traceSubjectStage({type:'RESULT_REVISION',id:'816'},[e('REPORT','1016','RESULT_REVISION','816')])).toBe('incoming')
  expect(traceDestination({type:'SAMPLE',id:'1419'},edges,p=>p==='qms:test:view')).toBe('/quality/samples/1419')
 })
 it('keeps finished samples and results on the existing finished stage and route',()=>{
  const edges=[e('FINISHED_SAMPLING_RECORD','107','SAMPLE','1640'),e('PRODUCTION_TEST','514','RESULT_REVISION','839')]
  // Undefined delegates to the existing finished-stage type list; it must not become incoming.
  expect(traceSubjectStage({type:'SAMPLE',id:'1640'},edges)).toBeUndefined()
  expect(traceSubjectStage({type:'RESULT_REVISION',id:'839'},edges)).toBeUndefined()
  expect(traceDestination({type:'SAMPLE',id:'1640'},edges,p=>p==='qms:finished-sampling:view')).toBe('/finished/sampling/107')
 })
})
