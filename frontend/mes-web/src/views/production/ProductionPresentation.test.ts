import {expect,it} from 'vitest'
import {productionTime,productionFieldLabel,productionFactValue,productionReferenceFields} from './productionPresentation'
import {frozenPrescriptionItems} from './frozenPrescription'
it('formats the same offset instant without changing a date-only value',()=>{
 expect(productionTime('2026-11-12T23:01:00Z')).toBe('2026/11/13 07:01')
 expect(productionTime('2026-11-13T07:01:00+08:00')).toBe('2026/11/13 07:01')
 expect(productionTime('2026-11-12')).toBe('2026-11-12')
})
it('keeps null and invalid evidence visible without manufacturing timestamps',()=>{expect(productionTime(null)).toBe('—');expect(productionTime('未提供日期')).toBe('未提供日期')})
it('resolves unit and actor references through existing reference types',()=>{expect(productionReferenceFields.unitId).toBe('unitId');expect(productionReferenceFields.weighedBy).toBe('userId');expect(productionReferenceFields.performedBy).toBe('userId')})
it('labels prescription lineage and preserves quantities',()=>{expect(productionFieldLabel('prescriptionItemId')).toBe('生产处方明细');expect(productionFieldLabel('previousRecordId')).toBe('前序记录');expect(productionFactValue('actualQty','96.000000')).toBe('96.000000')})
it('formats timestamps only for timestamp fields',()=>{expect(productionFactValue('chargedAt','2026-11-11T11:43:43.424Z')).toBe('2026/11/11 19:43');expect(productionFactValue('reason','2026-11-11T11:43:43.424Z')).toBe('2026-11-11T11:43:43.424Z')})
it('leaves frozen source evidence unchanged when decorating recipe rows',()=>{const source={processSnapshot:{snapshot:{prescription:{items:[{formulaItemId:'1',materialId:'6',requiredQty:'96',unitId:'2'}]},materials:[{id:'6',materialName:'威灵仙'}]}}};const before=JSON.stringify(source);const rows=frozenPrescriptionItems(source);expect(rows[0]?.materialName).toBe('威灵仙');expect(JSON.stringify(source)).toBe(before)})
