import {expect,it} from 'vitest'
import {mount} from '@vue/test-utils'
import ProductionFacts from './ProductionFacts.vue'
it('hides nested personnel qualifications on charge facts without changing source evidence',()=>{
 const charge={id:'163',executionUnitId:'628',chargedQty:'96.000000',unitId:'2',chargedBy:'11572',gateEvidence:[{action:'charge-create',qualifications:[]}]}
 const before=JSON.stringify(charge)
 const wrapper=mount(ProductionFacts,{props:{value:charge,hidePersonnelQualifications:true},global:{stubs:{ReadReference:{props:['value'],template:'<span>{{value}}</span>'}}}})
 expect(wrapper.text()).toContain('96.000000')
 expect(wrapper.text()).toContain('11572')
 expect(wrapper.text()).not.toContain('人员资格')
 expect(wrapper.text()).not.toContain('暂无记录')
 expect(JSON.stringify(charge)).toBe(before)
 wrapper.unmount()
})
it('leaves qualification visibility unchanged for other production facts',()=>{
 const wrapper=mount(ProductionFacts,{props:{value:{gateEvidence:[{qualifications:[]}]}}})
 expect(wrapper.text()).toContain('暂无记录')
 wrapper.unmount()
})
