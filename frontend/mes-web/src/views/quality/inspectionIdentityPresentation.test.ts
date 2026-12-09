import {describe,it,expect} from 'vitest'
import {beijingDate,inspectionIdentityPresentation} from './inspectionIdentityPresentation'
import scenario from './incomingReferenceScenario.json'
describe('read-only inspection presentation',()=>{
 it('uses Beijing calendar day across UTC midnight and leaves calendar dates unchanged',()=>{
  expect(beijingDate('2026-11-11T22:58:32Z')).toBe('2026-11-12')
  expect(beijingDate('2026-11-11')).toBe('2026-11-11')
  expect(beijingDate('2026-11-11T22:58:32')).toBe('2026-11-11T22:58:32')
  expect(beijingDate(null,'未开始')).toBe('未开始')
 })
 it('formats existing sample quantities while preserving source projections',()=>{
  const refs={'sampleId:1638':{name:'检验样',row:scenario.sample},'samplingTaskId:880':{name:'取样记录',row:scenario.sampling},'unitId:6':{name:'张',row:scenario.unit}}
  const before=JSON.stringify(refs)
  const values=inspectionIdentityPresentation(scenario.record,undefined,undefined,refs)
  expect(values.find(f=>f.label==='计划取样量')?.value).toBe('2 张')
  expect(values.find(f=>f.label==='本任务检验样量')?.value).toBe('1 张')
  expect(JSON.stringify(refs)).toBe(before)
 })
})
