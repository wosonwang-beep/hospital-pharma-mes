import {describe,it,expect} from 'vitest'
import {processNameLabel,processMetadataLabel} from './model'
describe('process list business name presentation',()=>{
 it('does not misclassify unnamed enabled processes as historical',()=>{
  expect(processNameLabel(null)).toBe('工艺名称未维护')
  expect(processNameLabel('')).toBe('工艺名称未维护')
  expect(processNameLabel('  ')).toBe('工艺名称未维护')
  expect(processNameLabel('喉咽茶合剂生产工艺')).toBe('喉咽茶合剂生产工艺')
  expect(processMetadataLabel(null)).toBe('未设置')
  expect(processMetadataLabel('V1.0')).toBe('V1.0')
  expect(processMetadataLabel(null)).toBe('未设置')
  expect(processMetadataLabel('V1.0')).toBe('V1.0')
 })
})