import {afterEach,describe,expect,it,vi} from 'vitest'
import {cleanup,render,screen} from '@testing-library/vue'
import InspectionReportOverview from './InspectionReportOverview.vue'

vi.mock('vue-router',()=>({useRouter:()=>({push:vi.fn()})}))
afterEach(cleanup)
const global={stubs:{ACard:{template:'<section><slot/></section>'},ATable:{template:'<div><slot name="emptyText"/></div>'},ATag:{template:'<span><slot/></span>'},AButton:{template:'<button><slot/></button>'}}}

describe('报告关联资料无法读取时的业务显示',()=>{
 it('does not present internal foreign keys as names or a material lot number',()=>{
  const {container}=render(InspectionReportOverview,{global,props:{record:{inspectionRequestId:'721',reviewedBy:'11566',approvedBy:'11567',status:'GENERATED'},request:{materialLotId:'1121',qcSpecificationVersionId:'201'},references:{}}})
  for(const internalId of ['721','11566','11567','1121','201'])expect(container.textContent).not.toContain(internalId)
  expect(screen.getAllByText('关联信息暂不可读取').length).toBeGreaterThan(0)
  expect(screen.getByText('批号暂不可读取')).toBeTruthy()
 })
 it('shows an empty report without inventing names, identifiers or results',()=>{
  const {container}=render(InspectionReportOverview,{global,props:{record:{},references:{}}})
  expect(screen.getAllByText('—').length).toBeGreaterThan(0)
  expect(screen.getByText('暂无报告项目')).toBeTruthy()
  expect(container.textContent).not.toContain('undefined')
 })
})
