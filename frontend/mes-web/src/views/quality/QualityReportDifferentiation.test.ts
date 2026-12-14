import {afterEach,describe,expect,it,vi} from 'vitest'
import {cleanup,render,screen} from '@testing-library/vue'
import {flushPromises,mount} from '@vue/test-utils'
import InspectionReportOverview from './InspectionReportOverview.vue'
import MaterialReleaseOverview from './MaterialReleaseOverview.vue'
import FinishedDetailView from '../finished/FinishedDetailView.vue'

const mocks=vi.hoisted(()=>({api:vi.fn(),can:vi.fn(()=>true)}))
vi.mock('vue-router',()=>({
 useRoute:()=>({meta:{resource:'reports',mode:'view'},params:{id:'901'},query:{},fullPath:'/finished/reports/901'}),
 useRouter:()=>({push:vi.fn()}),
 onBeforeRouteLeave:vi.fn(),
 onBeforeRouteUpdate:vi.fn()
}))
vi.mock('../../api/http',()=>({api:mocks.api,idempotencyKey:()=>'report-diff-check',errorMessage:(e:Error)=>e.message}))
vi.mock('../../stores/auth',()=>({useAuthStore:()=>({can:mocks.can})}))

afterEach(()=>{cleanup();mocks.api.mockReset();mocks.can.mockReturnValue(true)})

const stubs={
 ACard:{props:['title'],template:'<section><h2 v-if="title">{{title}}</h2><slot/></section>'},
 ATable:{template:'<div><slot name="emptyText"/></div>'},
 ATag:{template:'<span><slot/></span>'},
 AButton:{template:'<button type="button"><slot/></button>'},
 AAlert:{props:['message'],template:'<div role="alert">{{message}}</div>'},
 ASpace:{template:'<div><slot/></div>'},
 ReadReference:true,
 IncomingReferencePicker:true,
 FinishedReferencePicker:true,
 TableOverflowHint:{template:'<div><slot/></div>'},
 AModal:true
}

// In-memory UI projection samples only (non-production, no DB writes, no fabricated lab sign-off claims).
describe('Raw-material vs Finished inspection report differentiation & info completeness',()=>{
 it('displays raw-material COA fields (supplier, manufacturer, vendor lot, expiry/retest, Beijing time) on InspectionReportOverview',()=>{
  const {container}=render(InspectionReportOverview,{
   global:{stubs},
   props:{
    record:{
     reportNo:'202612140001',
     organizationName:'仁济医院制剂室',
     inspectionRequestId:'301',
     requestType:'INITIAL',
     overallResult:'PASS',
     status:'APPROVED',
     reviewedBy:'21',
     reviewedAt:'2026-12-13T16:30:00Z',
     approvedBy:'22',
     approvedAt:'2026-12-13T17:15:00Z',
     items:[{
      id:'1',
      inspectionItemId:'401',
      qcSpecificationItemId:'501',
      itemGroup:'性状',
      result:{sampleId:'601',testExecutionId:'701',resultText:'无色结晶性粉末',effectiveConclusion:'PASS'}
     }]
    },
    request:{
     id:'301',
     requestNo:'202612140002',
     requestType:'INITIAL',
     materialLotId:'801',
     qcSpecificationVersionId:'901',
     requestedQuantity:'25.000000',
     requestedUnitId:'10',
     requestedPackageCount:5
    },
    lot:{
     id:'801',
     lotNo:'20261201',
     manufacturerLotNo:'MFG-KCL-202611',
     manufactureDate:'2026-11-01',
     expiryDate:'2028-10-31',
     retestDate:'2027-10-31',
     materialSnapshot:{materialName:'氯化钾（药用级）',specification:'500g/瓶',packSpec:'药用高密度聚乙烯瓶'},
     sourceSnapshot:{supplierName:'国药控股上海药业有限公司',manufacturerName:'上海医药原料药厂'}
    },
    references:{
     'inspectionRequestId:301':{name:'202612140002',row:{},route:'/quality/inspection-requests/301'},
     'sampleId:601':{name:'202612140003',row:{sampledAt:'2026-12-13T01:00:00Z',receivedAt:'2026-12-13T02:00:00Z'},route:'/quality/samples/601'},
     'testExecutionId:701':{name:'执行 1',row:{performedBy:'23',completedAt:'2026-12-13T06:00:00Z'}},
     'inspectionItemId:401':{name:'外观性状',row:{itemName:'外观性状',resultType:'TEXT',textAcceptanceCriteria:'无色结晶性粉末'}},
     'qcSpecificationVersionId:901':{name:'氯化钾原料质量标准',row:{basisReference:'《中国药典》2025年版二部'}},
     'requestedUnitId:10':{name:'kg',row:{}},
     'performedBy:23':{name:'周敏',row:{}},
     'reviewedBy:21':{name:'陈复核',row:{}},
     'approvedBy:22':{name:'林审批',row:{}}
    }
   }
  })
  const text=container.textContent??''
  expect(text).toContain('原料检验报告')
  expect(text).toContain('原辅料检验报告书')
  expect(text).toContain('国药控股上海药业有限公司')
  expect(text).toContain('上海医药原料药厂')
  expect(text).toContain('MFG-KCL-202611')
  expect(text).toContain('25 kg / 5 件')
  expect(text).toContain('2026-11-01')
  expect(text).toContain('2028-10-31（复验期 2027-10-31）')
  expect(text).toContain('首次检验（共 1 项）')
  expect(text).toContain('氯化钾原料质量标准（《中国药典》2025年版二部）')
  expect(text).toContain('复核时间（北京时间）')
  expect(text).toContain('2026/12/14 00:30:00')
  expect(text).not.toContain('生产车间')
  expect(text).not.toContain('UTC')
 })

 it('displays finished-product report fields (workshop, batch qty, manufacture/expiry date, sampling/received date) without supplier fields',async()=>{
  mocks.api.mockImplementation(async({url}:{url:string})=>{
   if(url==='/quality/finished-inspection-reports/901')return {
    id:'901',
    reportNo:'202612140008',
    organizationName:'仁济医院制剂室',
    workshop:'口服液体制剂车间',
    inspectionRequestId:'302',
    mainBatchId:'802',
    finishedSchemaVersion:2,
    overallConclusion:'PASS',
    status:'APPROVED',
    approvedAt:'2026-12-14T03:00:00Z',
    summary:{
     mainBatchId:'802',
     finishedSchemaVersion:2,
     specification:{specificationName:'氯化钾口服溶液成品标准',basisReference:'沪药制字 Z20240018'},
     samplingRecords:[{sampledAt:'2026-12-13T01:30:00Z'}],
     samples:[{sampleNo:'202612130005',sampledAt:'2026-12-13T01:30:00Z',receivedAt:'2026-12-13T03:00:00Z'}],
     items:[{
      standard:{specificationItemId:'1',itemName:'pH值',itemGroup:'检查',resultType:'NUMERIC',lowerLimit:'4.0',upperLimit:'5.5',unitId:'11'},
      effectiveResult:{resultNumeric:'4.85',resultUnitId:'11',recordedBy:'31',reviews:[{reviewedBy:'32'}]},
      conclusion:'PASS',
      originalResults:[]
     }]
    },
    reviews:[]
   }
   if(url==='/quality/finished-inspection-requests/302')return {
    id:'302',
    inspectionRequestNo:'202612130004',
    specificationSnapshot:{productSnapshot:{productName:'氯化钾口服溶液',specification:'100mL:10g',dosageForm:'口服溶液剂',packSpec:'棕色聚酯瓶'}},
    batch:{batchNo:'2026121201',workshop:'口服液体制剂车间',plannedQty:'120000',unitId:'12',finishedManufactureDate:'2026-12-12',finishedExpiryDate:'2027-12-11'}
   }
   if(url==='/units/11')return {unitName:'pH'}
   if(url==='/units/12')return {unitName:'mL'}
   if(url==='/users/31')return {displayName:'周敏'}
   if(url==='/users/32')return {displayName:'陈复核'}
   return {}
  })
  const wrapper=mount(FinishedDetailView,{shallow:true,global:{stubs}})
  await flushPromises()
  const text=wrapper.text()
  expect(text).toContain('成品检验报告')
  expect(text).toContain('成品检验报告书')
  expect(text).toContain('氯化钾口服溶液')
  expect(text).toContain('口服溶液剂 / 棕色聚酯瓶')
  expect(text).toContain('口服液体制剂车间')
  expect(text).toContain('120000 mL')
  expect(text).toContain('2026-12-12')
  expect(text).toContain('2027-12-11')
  expect(text).toContain('202612130004')
  expect(text).toContain('202612130005')
  expect(text).toContain('氯化钾口服溶液成品标准（沪药制字 Z20240018）')
  expect(text).not.toContain('供应商')
  expect(text).not.toContain('厂家批号')
  wrapper.unmount()
 })

 it('displays supplier, manufacturer, dates, and expiry warning on MaterialReleaseOverview',()=>{
  render(MaterialReleaseOverview,{
   global:{stubs},
   props:{
    record:{qualityStatus:'PENDING_QA_RELEASE',inventoryStatus:'BLOCKED',eligibleForRelease:false,gateReasons:[],reports:[],investigations:[],decisions:[]},
    lot:{
     lotNo:'20261001',
     manufacturerLotNo:'MFG-NA-202609',
     manufactureDate:'2025-10-01',
     expiryDate:'2026-10-01',
     retestDate:'2026-09-01',
     materialSnapshot:{materialName:'苯甲酸钠',specification:'500g/袋'},
     sourceSnapshot:{supplierName:'上海医药供应站',manufacturerName:'江苏药用辅料厂'}
    },
    gateText:()=>''
   }
  })
  expect(screen.getByText('上海医药供应站')).toBeTruthy()
  expect(screen.getByText('江苏药用辅料厂')).toBeTruthy()
  expect(screen.getByText('MFG-NA-202609')).toBeTruthy()
  expect(screen.getByText('已过有效期')).toBeTruthy()
 })
})
