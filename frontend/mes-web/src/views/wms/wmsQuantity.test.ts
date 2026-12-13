import {describe, expect, it} from 'vitest'
import {addWmsQuantities, compareWmsQuantity, convertWmsQuantity, formatWmsQuantity, isPositiveWmsQuantity, subtractWmsQuantity} from './wmsQuantity'

// Pure in-memory arithmetic. The conversion factors express registered direct
// kg/g relationships, not a production, inventory, release or signature fact.
const conversions = [
 {fromUnitId:'kg',toUnitId:'g',materialId:null,factor:'1000'},
 {fromUnitId:'g',toUnitId:'kg',materialId:null,factor:'0.001'},
]
describe('WMS exact quantity presentation and comparisons',()=>{
 it('preserves all stored digits without floating point or six-place display rounding',()=>{
  expect(formatWmsQuantity('9007199254740993.123456')).toBe('9,007,199,254,740,993.123456')
  expect(formatWmsQuantity('1000.000000',{grouping:false})).toBe('1000')
  expect(formatWmsQuantity('0.000001')).toBe('0.000001')
  expect(formatWmsQuantity('-0.000000')).toBe('0')
  expect(formatWmsQuantity(undefined)).toBe('—')
 })
 it('compares and sums exact decimal values at ledger boundaries',()=>{
  expect(compareWmsQuantity('999999999999.999999','999999999999.999998')).toBe(1)
  expect(addWmsQuantities(['0.1','0.2'])).toBe('0.3')
  expect(subtractWmsQuantity('1','0.000001')).toBe('0.999999')
  expect(isPositiveWmsQuantity('0.000001')).toBe(true)
  expect(isPositiveWmsQuantity('0.000000')).toBe(false)
  expect(isPositiveWmsQuantity('1000000000000')).toBe(false)
 })
 it('converts both units only through their registered direct factors',()=>{
  expect(convertWmsQuantity('500','g','kg','chloride',conversions,6)).toBe('0.5')
  expect(convertWmsQuantity('2','kg','g','chloride',conversions,6)).toBe('2000')
  expect(()=>convertWmsQuantity('1','kg','g','chloride',[],6)).toThrow()
  expect(()=>convertWmsQuantity('1','g','kg','chloride',[conversions[0]!],6)).toThrow()
 })
 it('uses the material conversion before the general conversion and rejects loss of precision',()=>{
  const rules=[...conversions,{fromUnitId:'mL',toUnitId:'g',materialId:'potassium-solution',factor:'1.03'}]
  expect(convertWmsQuantity('100','mL','g','potassium-solution',rules,6)).toBe('103')
  expect(()=>convertWmsQuantity('100','mL','g','water',rules,6)).toThrow()
  expect(()=>convertWmsQuantity('0.000001','g','kg','chloride',conversions,6)).toThrow()
  expect(()=>convertWmsQuantity('0.001','g','g','chloride',[],2)).toThrow()
 })
})
