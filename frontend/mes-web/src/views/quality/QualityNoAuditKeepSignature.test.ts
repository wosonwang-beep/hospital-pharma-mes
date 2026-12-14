import {describe,it,expect} from 'vitest'
import {commandBody as incomingCommandBody,schemas} from './incomingModel'
import {commandBody as finishedCommandBody,commands as finishedCommands} from '../finished/model'
import {releaseCommand,type FinishedReview} from './finishedReleaseModel'

describe('DCP-QUALITY-NO-AUDIT-KEEP-SIGNATURE-001 contracts',()=>{
 it('makes reason optional across incoming schemas while retaining signature requirement',()=>{
  expect(schemas.Reason?.required??[]).not.toContain('reason')
  expect(schemas.SignedCommand?.required??[]).not.toContain('reason')
  expect(schemas.SignedCommand?.required??[]).toContain('reauthToken')
  expect(incomingCommandBody(schemas.Reason!,{})).toEqual({})
  expect(incomingCommandBody(schemas.InspectionReportCommand!,{inspectionRequestId:'1020'})).toEqual({inspectionRequestId:'1020'})
 })

 it('allows blank reason in finished quality commands while preserving signed flags',()=>{
  expect(finishedCommands.approve?.signed).toEqual({type:'FINISHED_INSPECTION_REPORT',meaning:'APPROVE'})
  expect(finishedCommands.sample?.signed).toEqual({type:'FINISHED_SAMPLING',meaning:'VERIFY'})
  expect(finishedCommandBody(finishedCommands.approve!,{},3)).toEqual({versionNo:3,reason:''})
  expect(finishedCommandBody(finishedCommands.report!,{reportNo:'FIR-20261214-01'},2)).toEqual({versionNo:2,reportNo:'FIR-20261214-01',reason:''})
 })

 it('allows blank reason in finished QA release decision while keeping signature envelope',()=>{
  const review:FinishedReview={mainBatchId:'582',versionNo:4,batchNo:'HYC-2026-001',status:'PENDING_QA',finishedSchemaVersion:2,finishedLots:[],gates:[],blockingCodes:[],reviewDigest:'b'.repeat(64),allowedActions:['RELEASE','REJECT']}
  expect(releaseCommand(review,'RELEASED','','','reauth-ok',null)).toEqual({
   versionNo:4,
   reason:'',
   signature:{reauthToken:'reauth-ok'},
   mainBatchId:'582',
   decision:'RELEASED',
   releaseBasis:'FULL_INSPECTION',
   reviewDigest:'b'.repeat(64)
  })
 })
})
