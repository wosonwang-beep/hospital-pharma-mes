import {afterEach,describe,expect,it} from 'vitest'
import {cleanup,fireEvent,render,screen} from '@testing-library/vue'
import InspectionReportDocument from './InspectionReportDocument.vue'
import {groupReportItems,formatResultWithUnit,formatReportConclusion} from './inspectionReportModel'
import {qcItemPayload,blankQcItem} from '../../api/qcSpecifications'

afterEach(cleanup)

const stubs = {
 AButton: {template: '<button type="button"><slot/></button>'}
}

// Unit-memory rendering & payload validation samples only; non-production, no DB/HTTP writes.
describe('InspectionReportDocument & DCP-INSPECTION-REPORT-GROUP-WORKSHOP-001', () => {
 it('groups items in canonical order only when persisted itemGroup is present', () => {
  const sections = groupReportItems([
   {id: '1', group: '检查', name: 'pH值', standard: '4.00 – 5.50', result: '4.85'},
   {id: '2', group: '性状', name: '外观', standard: '应为无色澄清液体', result: '无色澄清液体'},
   {id: '3', group: '鉴别', name: '钾盐鉴别', standard: '应呈正反应', result: '呈正反应'},
   {id: '4', group: '微生物', name: '需氧菌总数', standard: '≤ 100 CFU/mL', result: '12 CFU/mL'}
  ])
  expect(sections.map(s => s.name)).toEqual(['性状', '鉴别', '检查', '微生物'])
 })

 it('does NOT fabricate group headings when historical items have no itemGroup', () => {
  const sections = groupReportItems([
   {id: '1', group: null, name: '性状描述', standard: '白色结晶', result: '符合规定'},
   {id: '2', group: '', name: '含量测定', standard: '95.0 – 105.0', result: '99.6 %'}
  ])
  expect(sections).toHaveLength(1)
  expect(sections[0]!.name).toBeNull()

  const {container} = render(InspectionReportDocument, {
   global: {stubs},
   props: {
    title: '成品检验报告书',
    organizationName: '仁济医院制剂室',
    reportNo: '202612090001',
    identityRows: [{leftLabel: '生产车间', leftValue: '口服液配制车间', rightLabel: '收样日期', rightValue: '2026-12-09'}],
    items: [
     {id: '1', group: null, name: '性状描述', standard: '白色结晶', result: '符合规定'},
     {id: '2', group: null, name: '含量测定', standard: '95.0 – 105.0', result: '99.6 %'}
    ],
    conclusionText: formatReportConclusion('PASS'),
    conclusionState: 'PASS',
    analystsText: '周敏',
    reviewersText: '陈复核'
   }
  })
  expect(container.textContent).not.toContain('【性状】')
  expect(container.textContent).not.toContain('【鉴别】')
  expect(container.textContent).not.toContain('【检查】')
  expect(container.textContent).toContain('仁济医院制剂室')
  expect(container.textContent).toContain('口服液配制车间')
  expect(container.textContent).toContain('周敏')
  expect(container.textContent).toContain('陈复核')
 })

 it('renders 3 columns and toggles paper preview mode cleanly', async () => {
  const {container} = render(InspectionReportDocument, {
   global: {stubs},
   props: {
    title: '成品检验报告书',
    organizationName: '仁济医院制剂室',
    reportNo: '202612090002',
    identityRows: [{leftLabel: '名称', leftValue: '氯化钾口服溶液', rightLabel: '规格', rightValue: '100mL:10g'}],
    items: [
     {id: '1', group: '性状', name: '外观', standard: '无色澄清液体', result: '无色澄清液体'},
     {id: '2', group: '检查', name: '含量', standard: '9.5 – 10.5', result: formatResultWithUnit('10.1', '%')}
    ],
    conclusionText: formatReportConclusion('PASS'),
    conclusionState: 'PASS',
    analystsText: '周敏',
    reviewersText: '李复核'
   }
  })
  const headers = [...container.querySelectorAll('.mes-report-results thead th')].map(el => el.textContent?.trim())
  expect(headers).toEqual(['检验项目', '标准规定', '检验结果'])
  expect(container.textContent).toContain('【性状】')
  expect(container.textContent).toContain('【检查】')
  expect(container.textContent).toContain('10.1 %')

  const article = container.querySelector('.mes-report-document')!
  expect(article.classList.contains('paper-preview')).toBe(false)
  await fireEvent.click(screen.getByText('查看纸张版式'))
  expect(article.classList.contains('paper-preview')).toBe(true)
  expect(screen.getByText('返回阅读')).toBeTruthy()
 })

 it('validates optional itemGroup in qcItemPayload', () => {
  const payload = qcItemPayload([
   {...blankQcItem(), itemCode: 'APP', itemName: '外观', itemGroup: ' 性状 ', resultType: 'TEXT', textAcceptanceCriteria: '白色结晶', methodCode: 'M1', methodVersion: '1'},
   {...blankQcItem(), itemCode: 'ASSAY', itemName: '含量', itemGroup: '   ', resultType: 'NUMERIC', lowerLimit: '95', upperLimit: '105', unitId: '1', methodCode: 'M2', methodVersion: '1'}
  ])
  expect(payload[0]!.itemGroup).toBe('性状')
  expect(payload[1]!.itemGroup).toBeNull()
  expect(() => qcItemPayload([
   {...blankQcItem(), itemCode: 'BAD', itemName: '超长', itemGroup: '分'.repeat(51), resultType: 'TEXT', textAcceptanceCriteria: '合格', methodCode: 'M3', methodVersion: '1'}
  ])).toThrow('检验分组不能超过 50 字')
 })
})
