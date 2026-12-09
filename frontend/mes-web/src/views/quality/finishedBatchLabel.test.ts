import {describe,it,expect} from 'vitest'
import {finishedBatchLabel} from './finishedReleaseModel'
describe('finished product subject presentation',()=>{
 it('uses the existing main batch for V2 even without a legacy material lot',()=>{
  expect(finishedBatchLabel({finishedSchemaVersion:2,batchNo:'HYTEA-20261109-002',finishedLots:[]},String)).toBe('HYTEA-20261109-002')
 })
 it('retains legacy lot resolution and absence without treating it as a release gate',()=>{
  expect(finishedBatchLabel({batchNo:'HYTEA-20261109-002',finishedLots:['1355']},id=>`物料批 ${id}`)).toBe('物料批 1355')
  expect(finishedBatchLabel({batchNo:'HYTEA-20261109-002',finishedLots:[]},String)).toBe('尚未形成')
 })
})
