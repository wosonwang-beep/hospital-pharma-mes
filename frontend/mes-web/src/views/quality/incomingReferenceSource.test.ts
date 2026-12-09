import {describe,it,expect} from 'vitest'
import {incomingReferenceId,incomingReferenceSource} from './incomingReferenceSource'

describe('existing inspection source references',()=>{
 it('accepts numeric user IDs and preserves long decimal string IDs without rounding',()=>{
  expect(incomingReferenceId(11567)).toBe('11567')
  expect(incomingReferenceId('9223372036854775807')).toBe('9223372036854775807')
  for(const value of [0,-1,1.5,NaN,Infinity,Number.MAX_SAFE_INTEGER+1,'../users','01',''])expect(incomingReferenceId(value)).toBeNull()
 })
 it('follows only sample lineage and its unit, never signed evidence or current result values',()=>{
  expect(incomingReferenceSource('sampleId',{samplingTaskId:'880',unitId:'6',materialLotId:'1355',signatureEvidence:{unitId:'1'}})).toEqual({samplingTaskId:'880',unitId:'6'})
 })
 it('reads plan and actual sampling units and receipt item units',()=>{
  expect(incomingReferenceSource('samplingTaskId',{plannedUnitId:'6',details:[{id:'830',unitId:'6',sampleId:'1638'}]})).toEqual({plannedUnitId:'6',details:[{unitId:'6'}]})
  expect(incomingReferenceSource('receiptId',{items:[{id:'830',unitId:'6'}]})).toEqual({items:[{unitId:'6'}]})
 })
 it('does not walk arbitrary fetched records or redefine frozen specifications',()=>{
  expect(incomingReferenceSource('qcSpecificationVersionId',{unitId:'6',signatureEvidence:{sampleId:'1638'}})).toEqual({})
 })
})
