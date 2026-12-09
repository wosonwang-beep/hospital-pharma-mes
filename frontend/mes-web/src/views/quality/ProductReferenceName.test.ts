import {expect,it,vi} from 'vitest'
import {mount,flushPromises} from '@vue/test-utils'
import {Select,Button,Alert} from 'ant-design-vue'
import Picker from './IncomingReferencePicker.vue'
const api=vi.hoisted(()=>vi.fn())
vi.mock('../../api/http',()=>({api,errorMessage:(e:Error)=>e.message}))
it('product selector shows the source product name, code and specification while preserving the ID',async()=>{
 // Current read-only product1; no invented product/quality evidence and no writes.
 const product={id:'1',productCode:'KCL30',productName:'氯化钾溶液',specification:'30ml:3g/瓶',dosageForm:'溶液剂',baseUnitId:'3',status:'ACTIVE'}
 const original=JSON.stringify(product);api.mockResolvedValue({items:[product],total:1,page:0,size:50})
 const w=mount(Picker,{props:{field:'productId',modelValue:'1',context:{}},global:{components:{ASelect:Select,AButton:Button,AAlert:Alert}}})
 try{await flushPromises();const selected=w.find('.ant-select-selection-item').text();expect(selected).toContain('氯化钾溶液');expect(selected).toContain('KCL30');expect(selected).toContain('30ml:3g/瓶');expect(w.props('modelValue')).toBe('1');expect(JSON.stringify(product)).toBe(original)}finally{w.unmount()}
})
