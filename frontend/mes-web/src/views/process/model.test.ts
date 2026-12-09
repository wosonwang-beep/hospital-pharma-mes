import {describe,it,expect} from 'vitest'
import {processNameLabel,processMetadataLabel} from './model'

describe('process display labels',()=>{
 it('does not infer historical status from an empty process name',()=>{
  expect(processNameLabel(null)).toBe('工艺名称未维护')
  expect(processNameLabel('   ')).toBe('工艺名称未维护')
  expect(processNameLabel('喉咽茶合剂生产工艺')).toBe('喉咽茶合剂生产工艺')
 })
 it('keeps missing metadata neutral instead of fabricating values',()=>{
  expect(processMetadataLabel(null)).toBe('未设置')
  expect(processMetadataLabel(undefined)).toBe('未设置')
  expect(processMetadataLabel('')).toBe('未设置')
  expect(processMetadataLabel('V1.0')).toBe('V1.0')
 })
})