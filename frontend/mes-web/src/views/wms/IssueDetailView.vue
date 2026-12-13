<script setup lang="ts">
import {ref,computed,watch,onBeforeUnmount} from 'vue'
import {useRoute,useRouter,onBeforeRouteLeave} from 'vue-router'
import {api,errorMessage,type Page} from '../../api/http'
import {useControlledRequest} from '../../api/controlled'
import {useAuthStore} from '../../stores/auth'
import ReadReference from '../master/ReadReference.vue'
import MaterialRequestPicker from './MaterialRequestPicker.vue'
import ProcessLookup from '../process/ProcessLookup.vue'
import {frozenPrescriptionItems} from '../production/frozenPrescription'
import {formatWmsQuantity as formatQty,isPositiveWmsQuantity,compareWmsQuantity,addWmsQuantities,subtractWmsQuantity,convertWmsQuantity,type WmsConversion} from './wmsQuantity'

interface Item {
 materialRequestItemId?:string;materialId?:string;materialName?:string;requestedQty?:string;alreadyIssuedQty?:string;remainingQty?:string
 requestUnitId?:string;requestUnitName?:string;unitName?:string;id?:string;prescriptionItemId?:string
 materialLotId:string;formulaItemId:string;issuedQty:string;unitId:string
}
interface EligibleLot {lotId:string;lotNo:string;expiryDate:string;locationSummary:string;availableQty:string;unitId:string;unitName:string;reservedForBatch:string}
interface Issue {materialRequestId?:string;materialRequestNo?:string;batchNo?:string;productName?:string;id:string;mainBatchId:string;issueNo:string;status:string;versionNo:number;issuedAt?:string;items:Item[];returns:Array<{id:string;issueItemId:string;quantity:string;unitId:string;reason:string;returnedBy:string;returnedAt:string}>}
const route=useRoute(),router=useRouter(),auth=useAuthStore(),request=useControlledRequest(),{error,conflict,busy}=request
const record=ref<Issue|null>(null),mainBatchId=ref(''),issueNo=ref(''),items=ref<Item[]>([]),reason=ref(''),baseline=ref(''),materialRequestId=ref(''),linkedRequest=ref<Record<string,any>|null>(null),requestPending=ref(false)
const recipeId=(value:Record<string,any>)=>String(value.formulaItemId??value.prescriptionItemId??value.recipeItemId??'')
const batchContext=ref<Record<string,any>>({}),formulaItems=computed(()=>frozenPrescriptionItems(batchContext.value).map((f):Record<string,any>=>({...f,formulaItemId:recipeId(f)})))
const productSpec=computed(()=>String(batchContext.value?.productSpecification??batchContext.value?.processSnapshot?.snapshot?.product?.specification??batchContext.value?.processSnapshot?.snapshot?.product?.spec??'—')||'—')
const productionLotNo=computed(()=>String(record.value?.batchNo??linkedRequest.value?.batchNo??batchContext.value?.batchNo??'—')||'—')
const reservations=ref<Array<Record<string,any>>>([]),reservationError=ref(''),reservationLoading=ref(false)
const eligibleLotsByMaterial=ref<Record<string,EligibleLot[]>>({}),lotErrors=ref<Record<string,string>>({}),lotLoading=ref<Record<string,boolean>>({})
const unitConversions=ref<WmsConversion[]>([]),unitScales=ref<Record<string,number>>({}),unitNames=ref<Record<string,string>>({}),conversionError=ref('')
let batchTicket=0,lotTicket=0,loadTicket=0,disposed=false
const materialTickets=new Map<string,number>()
let conversionPromise:Promise<void>|undefined
let conversionsLoaded=false
const create=computed(()=>route.meta.mode==='create'),edit=computed(()=>create.value||route.meta.mode==='edit'),editable=computed(()=>edit.value&&(!record.value||record.value.status==='DRAFT')&&!busy.value&&!conflict.value)
const blank=():Item=>({materialLotId:'',formulaItemId:'',issuedQty:'',unitId:''})
const isFilled=(item:Item)=>Boolean(item.id||item.materialLotId||recipeId(item)||item.issuedQty||item.unitId||item.materialRequestItemId)
const visibleItems=computed(()=>items.value.map((item,index)=>({item,index})).filter(({item})=>isFilled(item)))
async function readAll(url:string,params:Record<string,unknown>={}){
 const rows:Record<string,any>[]=[];let page=0,total=0
 do{
  const data=await api<Page<Record<string,any>>>({url,params:{...params,page:page++,size:100}})
  const next=data.items??[];rows.push(...next);total=data.total??rows.length
  if(!next.length&&rows.length<total)throw Error('列表未完整读取，请重试')
 }while(rows.length<total&&!disposed)
 return rows
}
async function loadUnitRules(){
 if(conversionsLoaded||!auth.can('master:uom:view'))return
 if(conversionPromise)return conversionPromise
 conversionError.value=''
 conversionPromise=(async()=>{
  try{
   const [rules,units]=await Promise.all([readAll('/unit-conversions'),readAll('/units')])
   if(disposed)return
   unitConversions.value=rules.map(r=>({fromUnitId:String(r.fromUnitId),toUnitId:String(r.toUnitId),materialId:r.materialId==null?null:String(r.materialId),factor:String(r.factor)}))
   unitScales.value=Object.fromEntries(units.map(u=>[String(u.id),typeof u.scale==='number'?u.scale:parseInt(String(u.scale),10)]))
   unitNames.value=Object.fromEntries(units.map(u=>[String(u.id),String(u.unitName??u.unitCode??'')]))
   conversionsLoaded=true
  }catch(e){if(!disposed)conversionError.value=errorMessage(e)}
  finally{conversionPromise=undefined}
 })()
 return conversionPromise
}
watch(mainBatchId,async id=>{
 const ticket=++batchTicket
 batchContext.value={};reservations.value=[];reservationError.value='';reservationLoading.value=false
 if(!id)return
 if(auth.can('production:batch:view')){
  try{const row=await api<Record<string,unknown>>({url:'/main-batches/'+id});if(ticket===batchTicket)batchContext.value=row}catch{/* The server remains authoritative when production lookup is restricted. */}
 }
 if(auth.can('wms:reservation:view')){
  reservationLoading.value=true
  try{const rows=await api<Array<Record<string,any>>>({url:'/main-batches/'+id+'/reservations'});if(ticket===batchTicket)reservations.value=Array.isArray(rows)?rows:[]}
  catch(e){if(ticket===batchTicket)reservationError.value=errorMessage(e)}
  finally{if(ticket===batchTicket)reservationLoading.value=false}
 }
})
onBeforeUnmount(()=>{disposed=true;batchTicket++;loadTicket++;materialTickets.clear()})
function materialIdFor(item:Item){
 if(item.materialId)return String(item.materialId)
 const hit=formulaItems.value.find(f=>recipeId(f)===recipeId(item))
 return hit?.materialId?String(hit.materialId):''
}
function formulaSpec(item:Item){
 const mid=materialIdFor(item),mats=Array.isArray(batchContext.value?.processSnapshot?.snapshot?.materials)?batchContext.value.processSnapshot.snapshot.materials:[]
 const mat=mid?mats.find((m:Record<string,any>)=>String(m.id??m.materialId)===mid):undefined
 return String(mat?.specification??mat?.packSpec??'—')||'—'
}
function formulaName(item:Item){
 if(item.materialName)return item.materialName
 const hit=formulaItems.value.find(f=>recipeId(f)===recipeId(item))
 return hit?.materialName?String(hit.materialName):recipeId(item)?'处方物料引用 '+recipeId(item):'—'
}
async function loadEligibleLotsForMaterials(materialIds:string[],batchId:string){
 const unique=[...new Set(materialIds.filter(Boolean))],ownerBatch=mainBatchId.value
 if(!unique.length)return
 for(const mid of unique){lotErrors.value[mid]='';lotLoading.value[mid]=true}
 if(!auth.can('wms:inventory:view')){
  for(const mid of unique){eligibleLotsByMaterial.value[mid]=[];lotErrors.value[mid]='当前账号无库存读取权限，请由获授权仓管员配批';lotLoading.value[mid]=false}
  return
 }
 if(batchId&&!reservations.value.length&&auth.can('wms:reservation:view')){
  try{const rows=await api<Array<Record<string,any>>>({url:'/main-batches/'+batchId+'/reservations'});if(mainBatchId.value===ownerBatch){reservations.value=Array.isArray(rows)?rows:[];reservationError.value=''}}
  catch(e){if(mainBatchId.value===ownerBatch)reservationError.value=errorMessage(e)}
 }
 if(disposed||mainBatchId.value!==ownerBatch)return
 await Promise.all(unique.map(async mid=>{
  const ticket=++lotTicket;materialTickets.set(mid,ticket)
  const current=()=>!disposed&&materialTickets.get(mid)===ticket&&mainBatchId.value===ownerBatch
  try{
   const params={materialId:mid,qualityStatus:'RELEASED',inventoryStatus:'AVAILABLE'}
   const [inventory,lots]=await Promise.all([readAll('/wms/inventory',params),readAll('/wms/material-lots',params)])
   const expiryByLot=new Map<string,string>(lots.map(l=>[String(l.id),String(l.expiryDate??'')] as [string,string]))
   const positive=inventory.filter(row=>compareWmsQuantity(row.onHandQty??'0','0')>0)
   const lotIds=[...new Set(positive.map(row=>String(row.materialLotId)))],eligible=new Set<string>()
   // Reuse the existing server qualification gate, including expiry, retest,
   // effective release and active quality investigations. Do not infer it from
   // the two inventory status labels or from a local browser clock.
   for(let start=0;start<lotIds.length;start+=8){
    const assessed=await Promise.all(lotIds.slice(start,start+8).map(async id=>({id,result:await api<Record<string,any>>({url:'/wms/material-lots/'+id+'/eligibility'})})))
    if(!current())return
    for(const {id,result} of assessed)if(result.eligible===true){eligible.add(id);if(result.lot?.expiryDate)expiryByLot.set(id,String(result.lot.expiryDate))}
   }
   const options:EligibleLot[]=positive.filter(row=>eligible.has(String(row.materialLotId))).map(row=>({
    lotId:String(row.materialLotId),lotNo:String(row.lotNo??row.materialLotId),expiryDate:expiryByLot.get(String(row.materialLotId))||'—',
    locationSummary:(row.locationBalances??[]).map((b:Record<string,any>)=>[b.warehouseName,b.locationName].filter(Boolean).join('/')).join('、')||'—',
    availableQty:String(row.availableQty??'0'),unitId:String(row.unitId??''),unitName:String(row.unitName??''),reservedForBatch:'0'
   })).sort((a,b)=>(a.expiryDate==='—'?'9999':a.expiryDate).localeCompare(b.expiryDate==='—'?'9999':b.expiryDate)||a.lotNo.localeCompare(b.lotNo))
   if(current()){eligibleLotsByMaterial.value[mid]=options;lotErrors.value[mid]=''}
  }catch(e){if(current()){eligibleLotsByMaterial.value[mid]=[];lotErrors.value[mid]=errorMessage(e)}}
  finally{if(current())lotLoading.value[mid]=false}
 }))
}
function reservationHint(item:Item,lotId:string){
 const rows=reservations.value.filter(r=>String(r.materialLotId)===String(lotId)&&recipeId(r)===recipeId(item)&&r.status==='ACTIVE')
 const units=[...new Set(rows.map(r=>String(r.unitId)))]
 if(!units.length)return ''
 return '本指令本处方项已预留 '+units.map(id=>{
  const name=unitNames.value[id]||(id===item.requestUnitId?item.requestUnitName:'')||(eligibleLotsByMaterial.value[materialIdFor(item)]??[]).find(l=>l.lotId===lotId&&l.unitId===id)?.unitName||'（原预留单位）'
  return formatQty(addWmsQuantities(rows.filter(r=>String(r.unitId)===id).map(r=>String(r.reservedQty??'0'))))+' '+name
 }).join('；')
}
function lotSummaryFor(item:Item){
 const hit=(eligibleLotsByMaterial.value[materialIdFor(item)]??[]).find(l=>l.lotId===String(item.materialLotId))
 if(!hit)return ''
 return hit.locationSummary+' · 效期 '+hit.expiryDate+' · 可用 '+formatQty(hit.availableQty)+' '+hit.unitName+(reservationHint(item,hit.lotId)?' · '+reservationHint(item,hit.lotId):'')
}
function state(){return JSON.stringify({materialRequestId:materialRequestId.value,mainBatchId:mainBatchId.value,issueNo:issueNo.value,items:items.value})}
const lineChecking=ref(false)
const lineModalOpen=ref(false),editingIndex=ref(-1),splitAfterIndex=ref(-1),lineModalErrors=ref<string[]>([]),removeIndex=ref<number|null>(null),lineDraft=ref<Item>(blank())
const draftEligibleLots=computed(()=>eligibleLotsByMaterial.value[materialIdFor(lineDraft.value)]??[])
const draftLotLoading=computed(()=>!!lotLoading.value[materialIdFor(lineDraft.value)])
const draftLotError=computed(()=>lotErrors.value[materialIdFor(lineDraft.value)]??'')
function sameDemand(a:Item,b:Item){return a.materialRequestItemId&&b.materialRequestItemId?String(a.materialRequestItemId)===String(b.materialRequestItemId):recipeId(a)===recipeId(b)}
function quantityInRequestUnit(item:Item){
 const target=String(item.requestUnitId||item.unitId)
 if(item.unitId!==target&&!auth.can('master:uom:view'))throw Error('当前账号无法读取换算依据，请使用申请单位')
 if(item.unitId!==target&&conversionError.value)throw Error('换算依据读取失败：'+conversionError.value)
 return convertWmsQuantity(item.issuedQty,item.unitId,target,materialIdFor(item),unitConversions.value,unitScales.value[target]??6)
}
function otherAllocatedQuantity(draft:Item,index:number){
 return addWmsQuantities(items.value.filter((r,i)=>i!==index&&sameDemand(r,draft)&&r.materialLotId&&isPositiveWmsQuantity(r.issuedQty)).map(quantityInRequestUnit))
}
const draftUnallocated=computed(()=>{
 if(!lineDraft.value.remainingQty)return ''
 try{
  const value=subtractWmsQuantity(lineDraft.value.remainingQty,otherAllocatedQuantity(lineDraft.value,editingIndex.value))
  return compareWmsQuantity(value,'0')<0?'0':value
 }catch{return ''}
})
function allocationErrors(d:Item,index:number){
 const errors:string[]=[]
 if(!recipeId(d))errors.push('缺少冻结处方物料信息')
 if(!d.materialLotId)errors.push('请选择已放行可用的物料批次')
 if(!isPositiveWmsQuantity(d.issuedQty))errors.push('本次出库量必须大于 0，最多 6 位小数')
 if(!d.unitId)errors.push('请选择出库单位')
 if(!errors.length&&d.remainingQty){
  try{
   const total=addWmsQuantities([otherAllocatedQuantity(d,index),quantityInRequestUnit(d)])
   if(compareWmsQuantity(total,d.remainingQty)>0)errors.push('本单累计配量 '+formatQty(total)+' 不能超过剩余待发量 '+formatQty(d.remainingQty)+'（申请单位）')
  }catch(e){errors.push(errorMessage(e))}
 }
 return errors
}
function openEditLine(index:number){
 if(!editable.value)return
 const target=items.value[index];if(!target)return
 editingIndex.value=index;splitAfterIndex.value=-1;lineModalErrors.value=[];lineDraft.value={...target,formulaItemId:recipeId(target)}
 const mid=materialIdFor(target)
 if(mid&&!eligibleLotsByMaterial.value[mid])void loadEligibleLotsForMaterials([mid],mainBatchId.value)
 lineModalOpen.value=true
}
function onDraftLotChange(value:unknown){
 const lotId=String(value??'')
 if(lotId&&!draftEligibleLots.value.some(l=>l.lotId===lotId))return
 lineDraft.value.materialLotId=lotId
 if(!lineDraft.value.issuedQty&&draftUnallocated.value&&lineDraft.value.unitId===(lineDraft.value.requestUnitId||lineDraft.value.unitId))lineDraft.value.issuedQty=draftUnallocated.value
}
async function confirmLineModal(){
 if(!editable.value||lineChecking.value)return
 lineChecking.value=true
 try{
  const original=lineDraft.value,index=editingIndex.value,splitAfter=splitAfterIndex.value,path=route.fullPath,owner=loadTicket,input=JSON.stringify(original)
  const d={...original,formulaItemId:recipeId(original)}
  if(d.requestUnitId&&d.unitId!==d.requestUnitId&&!unitConversions.value.length)await loadUnitRules()
  if(disposed||!lineModalOpen.value||!editable.value||lineDraft.value!==original||editingIndex.value!==index||splitAfterIndex.value!==splitAfter||path!==route.fullPath||owner!==loadTicket||input!==JSON.stringify(lineDraft.value))return
  const errors=allocationErrors(d,index);lineModalErrors.value=errors
  if(errors.length)return
  if(index<0)items.value.splice(splitAfter+1,0,d)
  else items.value[index]=d
  lineModalOpen.value=false
 }finally{lineChecking.value=false}
}
function splitAllocation(index:number){
 if(!editable.value)return
 const item=items.value[index];if(!item)return
 editingIndex.value=-1;splitAfterIndex.value=index;lineModalErrors.value=[]
 lineDraft.value={...item,id:undefined,materialLotId:'',issuedQty:'',unitId:item.requestUnitId||item.unitId,unitName:item.requestUnitName||item.unitName}
 lineModalOpen.value=true
 const mid=materialIdFor(item);if(mid&&!eligibleLotsByMaterial.value[mid])void loadEligibleLotsForMaterials([mid],mainBatchId.value)
}
function confirmRemoveLine(){
 if(removeIndex.value===null)return
 const row=items.value[removeIndex.value];if(row&&!row.id)items.value.splice(removeIndex.value,1)
 if(!items.value.length)items.value=[blank()]
 removeIndex.value=null
}
function demandFields(d:Record<string,any>){
 return {materialRequestItemId:String(d.id),materialId:String(d.materialId??''),materialName:d.materialName,requestedQty:String(d.requestedQty??''),alreadyIssuedQty:String(d.issuedQty??'0'),remainingQty:String(d.remainingQty??''),requestUnitId:String(d.unitId??''),requestUnitName:String(d.unitName??'')}
}
function demandLine(d:Record<string,any>):Item{return {...demandFields(d),materialLotId:'',formulaItemId:recipeId(d),issuedQty:'',unitId:String(d.unitId??''),unitName:String(d.unitName??'')}}
function confirmRequestSwitch(id:string){
 return id===materialRequestId.value||(!items.value.some(i=>i.materialLotId||i.issuedQty)&&!reason.value.trim())||window.confirm('切换领料申请将放弃当前配批和数量输入，是否继续？')
}
function chooseRequest(r:Record<string,any>){
 if(r.status&&!['SUBMITTED','PARTIALLY_ISSUED'].includes(String(r.status))){error.value='该领料申请已不可配批，请重新选择';return}
 linkedRequest.value=r;materialRequestId.value=String(r.id);mainBatchId.value=String(r.mainBatchId)
 eligibleLotsByMaterial.value={};lotErrors.value={};lotLoading.value={}
 const pending=(r.items??[]).filter((i:Record<string,any>)=>isPositiveWmsQuantity(i.remainingQty))
 items.value=pending.map(demandLine)
 void loadEligibleLotsForMaterials(pending.map((i:Record<string,any>)=>String(i.materialId??'')),r.mainBatchId)
 void loadUnitRules()
}
async function load(){
 const ticket=++loadTicket;request.clear();requestPending.value=false;busy.value=true
 try{
  linkedRequest.value=null;eligibleLotsByMaterial.value={};lotErrors.value={};lotLoading.value={}
  if(create.value){
   record.value=null;materialRequestId.value=String(route.query.materialRequestId??'');mainBatchId.value='';issueNo.value='';items.value=[blank()]
   if(materialRequestId.value){const source=await api<Record<string,any>>({url:'/material-requests/'+materialRequestId.value});if(ticket!==loadTicket)return;chooseRequest(source)}
  }else{
   const fetched=await api<Issue>({url:'/material-issues/'+route.params.id});if(ticket!==loadTicket)return
   record.value=fetched;materialRequestId.value=fetched.materialRequestId??'';mainBatchId.value=fetched.mainBatchId;issueNo.value=fetched.issueNo
   items.value=fetched.items.map(i=>({...i,formulaItemId:recipeId(i)}))
   if(materialRequestId.value){
    const source=await api<Record<string,any>>({url:'/material-requests/'+materialRequestId.value});if(ticket!==loadTicket)return
    linkedRequest.value=source
    items.value=items.value.map(i=>{
     const d=(source.items??[]).find((r:Record<string,any>)=>String(r.id)===String(i.materialRequestItemId)||(!i.materialRequestItemId&&recipeId(r)===recipeId(i)))
     return d?{...i,...demandFields(d)}:i
    })
    if(fetched.status==='DRAFT'){
     const missing=(source.items??[]).filter((d:Record<string,any>)=>isPositiveWmsQuantity(d.remainingQty)&&!items.value.some(i=>String(i.materialRequestItemId)===String(d.id)))
     items.value.push(...missing.map(demandLine))
    }
   }
   if(edit.value)void loadEligibleLotsForMaterials(items.value.map(materialIdFor),mainBatchId.value)
   void loadUnitRules()
  }
  baseline.value=state()
 }catch(e){if(ticket===loadTicket)await request.failure(e)}
 finally{if(ticket===loadTicket)busy.value=false}
}
const reloaded=ref(false)
async function reloadConflict(){
 if(busy.value)return
 const path=route.fullPath,draft=JSON.parse(JSON.stringify({materialRequestId:materialRequestId.value,mainBatchId:mainBatchId.value,issueNo:issueNo.value,items:items.value,reason:reason.value}))
 reloaded.value=false;await load();if(route.fullPath!==path)return
 materialRequestId.value=draft.materialRequestId;mainBatchId.value=draft.mainBatchId;issueNo.value=draft.issueNo
 items.value=draft.items.map((i:Item)=>{const d=(linkedRequest.value?.items??[]).find((r:Record<string,any>)=>String(r.id)===String(i.materialRequestItemId));return d?{...i,...demandFields(d)}:i})
 reason.value=draft.reason;reloaded.value=!error.value;conflict.value=true
}
function acknowledgeConflict(){if(reloaded.value&&!busy.value){request.clear();reloaded.value=false}}
async function save(action=''){
 if(busy.value||conflict.value||requestPending.value)return
 const path=route.fullPath,owner=loadTicket,recordId=record.value?.id,input=state(),inputReason=reason.value
 const ownsIntent=()=>!disposed&&path===route.fullPath&&owner===loadTicket&&recordId===record.value?.id&&input===state()&&inputReason===reason.value
 busy.value=true;error.value=''
 try{
  if(action&&!reason.value.trim())throw Error('请填写操作原因')
  if(!action&&create.value&&!materialRequestId.value)throw Error('请先选择已提交的领料申请单')
  if(!action&&materialRequestId.value&&(!linkedRequest.value||!['SUBMITTED','PARTIALLY_ISSUED'].includes(String(linkedRequest.value.status))))throw Error('领料申请状态已不可配批，请读取最新申请核对')
  if(!action&&batchContext.value.status&&!['RELEASED','IN_PROGRESS'].includes(String(batchContext.value.status)))throw Error('仅已下达或执行中的生产指令可出库')
  const allocatedLines=items.value.filter(i=>Boolean(i.materialLotId||i.issuedQty))
  if(!action&&!allocatedLines.length)throw Error('请至少为一条需求物料完成配批并填写本次出库量')
  if(!action){
   if(allocatedLines.some(i=>i.requestUnitId&&i.unitId!==i.requestUnitId))await loadUnitRules()
   if(!ownsIntent())return
   for(const item of allocatedLines){
    const errors=allocationErrors(item,items.value.indexOf(item));if(errors.length)throw Error(errors.join('；'))
    const mid=materialIdFor(item)
    if(auth.can('wms:inventory:view')&&mid){
     if(lotLoading.value[mid])throw Error('批次候选正在读取，请稍后保存')
     if(lotErrors.value[mid])throw Error('批次候选读取失败，请重试后保存')
     if(!eligibleLotsByMaterial.value[mid]?.some(l=>l.lotId===String(item.materialLotId)))throw Error('所选批次已不在该物料已放行可用候选中，请重新配批')
    }
   }
  }
  const current=record.value,effectiveReason=reason.value.trim()||(create.value?'按领料申请创建出库单':'编辑出库单')
  const body=action==='confirm'?{versionNo:current!.versionNo,reason:reason.value}:
   {...(materialRequestId.value?{materialRequestId:materialRequestId.value}:{}),mainBatchId:mainBatchId.value,...(issueNo.value.trim()?{issueNo:issueNo.value.trim()}:{}),items:allocatedLines.map(i=>({materialLotId:i.materialLotId,formulaItemId:recipeId(i),issuedQty:i.issuedQty,unitId:i.unitId,...(i.materialRequestItemId?{materialRequestItemId:i.materialRequestItemId}:{})})),reason:effectiveReason,...(current?{versionNo:current.versionNo}:{})}
  if(!ownsIntent())return
  const result=await request.mutate<Issue>(current?'/material-issues/'+current.id+(action?'/'+action:''):'/material-issues',current&&!action?'PUT':'POST',body,current?.versionNo)
  if(!ownsIntent())return
  baseline.value=state();reason.value=''
  await router.replace({path:'/wms/issues/'+result.id,query:route.query})
  await load()
 }catch(e){if(ownsIntent())await request.failure(e)}finally{if(!disposed&&owner===loadTicket&&path===route.fullPath)busy.value=false}
}
watch(materialRequestId,id=>{if(!id&&create.value){if(linkedRequest.value)mainBatchId.value='';linkedRequest.value=null;items.value=[blank()];eligibleLotsByMaterial.value={};lotErrors.value={};lotLoading.value={}}})
onBeforeRouteLeave(()=>!edit.value||baseline.value===state()||window.confirm('离开将放弃未保存的出库输入，是否继续？'))
watch(()=>route.fullPath,load,{immediate:true})
</script>

<template>
  <main :data-ui-template="edit?'T2':'T3'" class="admin-page master-page">
    <header class="admin-page-header">
      <div>
        <a-button v-if="!edit" type="link" @click="router.push({path:'/wms/issues',query:route.query})">← 返回出库列表</a-button>
        <h1>{{create?'新增出库单':edit?'编辑出库单':'出库单详情'}}</h1>
        <p v-if="record&&!edit">{{record.issueNo}} · {{record.status==='CONFIRMED'?'已确认':record.status==='DRAFT'?'草稿':'已关闭'}}</p>
      </div>
      <a-space>
        <a-button v-if="record?.status==='DRAFT'&&!edit&&auth.can('wms:issue:update')" @click="router.push({path:`/wms/issues/${record.id}/edit`,query:route.query})">编辑</a-button>
        <a-button v-if="record?.status==='CONFIRMED'&&auth.can('wms:issue:return')" @click="router.push({path:'/wms/returns/create',query:{issueId:record!.id}})">登记退料</a-button>
      </a-space>
    </header>

    <a-alert v-if="error" type="error" :message="error" show-icon/>
    <a-alert v-if="conflict" type="warning" message="记录已变化，输入已保留。请核对后重新加载。">
      <template #action>
        <a-button :disabled="request.busy.value" @click="reloadConflict">读取最新记录</a-button>
        <a-button :disabled="request.busy.value||!reloaded" @click="acknowledgeConflict">确认已核对当前版本</a-button>
        <span v-if="reloaded">当前版本 {{record?.versionNo}}</span>
      </template>
    </a-alert>

    <a-card :title="create?'出库信息（先选领料申请，再逐项配批出库）':'出库信息'" class="form-section">
      <div class="master-form">
        <label><span class="form-field-label">领料申请 <span v-if="create" aria-hidden="true">*</span></span><MaterialRequestPicker v-if="editable&&!record" v-model="materialRequestId" :key="route.fullPath" :before-change="confirmRequestSwitch" @selected="chooseRequest" @pending="requestPending=$event"/><span v-else class="master-read-value">{{record?.materialRequestNo||linkedRequest?.requestNo||'历史兼容记录：未关联申请'}}</span></label>
        <label><span class="form-field-label">出库单号</span><span v-if="create" class="master-read-value wms-auto-no">保存时按日流水自动生成（YYYYMMDD0001）</span><span v-else class="master-read-value">{{issueNo||'—'}}</span></label>
        <label><span class="form-field-label">生产指令</span><ReadReference v-if="mainBatchId" field="mainBatchId" :value="mainBatchId" :name="record?.batchNo||linkedRequest?.batchNo"/><span v-else class="master-read-value">请先选择领料申请</span></label>
        <label><span class="form-field-label">生产批号</span><span class="master-read-value">{{productionLotNo}}</span></label>
        <label><span class="form-field-label">产品</span><span class="master-read-value">{{record?.productName||linkedRequest?.productName||batchContext?.productName||'由领料申请带出'}}</span></label>
        <label><span class="form-field-label">产品规格</span><span class="master-read-value">{{productSpec}}</span></label>
      </div>
    </a-card>

    <a-alert v-if="edit||record?.status==='DRAFT'" type="info" show-icon message="确认出库前，须已有本生产指令、对应处方项与物料批次的有效预留。提交领料申请不会自动预留；已退料不会重新增加原申请待发量。"/>
    <a-alert v-if="reservationError" type="warning" :message="'预留读取失败：'+reservationError"><template #action><a-button @click="loadEligibleLotsForMaterials(items.map(materialIdFor),mainBatchId)">重新读取批次及预留</a-button></template></a-alert>
    <p v-if="edit&&!auth.can('wms:reservation:view')" class="sub-line">当前账号无法查看预留，请由获授权人员核对后确认出库。</p>
    <a-card :title="edit?`出库配批明细（${visibleItems.length} 项）`:'出库明细'" class="form-section issue-items">
      <div v-if="edit" class="table-scroll">
        <table class="wms-t2-table">
          <thead><tr><th>序号</th><th>物料名称 / 规格</th><th>申请量</th><th>已发 / 待发量</th><th>分配物料批次与库位效期</th><th>本次出库量</th><th>单位</th><th>操作</th></tr></thead>
          <tbody>
            <tr v-for="({item,index},rowIdx) in visibleItems" :key="item.id||index">
              <td>{{rowIdx+1}}</td>
              <td><b>{{formulaName(item)}}</b><small class="sub-line">{{formulaSpec(item)}}</small></td>
              <td class="num">{{item.requestedQty?formatQty(item.requestedQty):'—'}} <ReadReference v-if="item.requestUnitId" field="unitId" :value="item.requestUnitId" :name="item.requestUnitName"/></td>
              <td class="num">{{item.alreadyIssuedQty?formatQty(item.alreadyIssuedQty):'0'}} / <b class="remain-num">{{item.remainingQty?formatQty(item.remainingQty):'—'}}</b> <ReadReference v-if="item.requestUnitId" field="unitId" :value="item.requestUnitId" :name="item.requestUnitName"/></td>
              <td>
                <template v-if="item.materialLotId">
                  <ReadReference field="materialLotId" :value="item.materialLotId"/>
                  <small v-if="lotSummaryFor(item)" class="sub-line">{{lotSummaryFor(item)}}</small>
                </template>
                <a-tag v-else color="orange">待仓管配批</a-tag>
              </td>
              <td class="num"><b>{{item.issuedQty?formatQty(item.issuedQty):'—'}}</b></td>
              <td><ReadReference v-if="item.unitId" field="unitId" :value="item.unitId" :name="item.unitId===item.requestUnitId?item.requestUnitName:undefined"/><span v-else>—</span></td>
              <td class="ops">
                <a-button type="link" :disabled="!editable" @click="openEditLine(index)">{{item.materialLotId?'修改配批':'配批出库'}}</a-button>
                <a-button v-if="editable&&materialRequestId&&item.materialRequestItemId" type="link" @click="splitAllocation(index)">拆分批次</a-button>
                <a-button v-if="!item.id&&items.length>1" type="link" danger :disabled="!editable" @click="removeIndex=index">移除</a-button>
              </td>
            </tr>
            <tr v-if="!visibleItems.length"><td colspan="8" class="wms-empty">请先在上方选择一张「已提交 / 部分出库」的领料申请单，系统将自动带出待发物料清单</td></tr>
          </tbody>
        </table>
      </div>
      <div v-else class="table-scroll">
        <table class="wms-t2-table">
          <thead><tr><th>序号</th><th>物料名称</th><th>规格</th><th>物料批次</th><th>出库数量</th><th>单位</th></tr></thead>
          <tbody>
            <tr v-for="(item,index) in items" :key="item.id||index">
              <td>{{index+1}}</td>
              <td><b>{{formulaName(item)}}</b></td>
              <td>{{formulaSpec(item)}}</td>
              <td><ReadReference field="materialLotId" :value="item.materialLotId"/></td>
              <td class="num">{{formatQty(item.issuedQty)}}</td>
              <td><ReadReference field="unitId" :value="item.unitId"/></td>
            </tr>
          </tbody>
        </table>
      </div>
    </a-card>

    <a-card v-if="record?.returns?.length" title="退料记录" class="form-section">
      <a-table :data-source="record.returns" row-key="id" :pagination="false" :scroll="{x:800}" :columns="[{title:'物料',key:'material'},{title:'物料批次',key:'lot'},{title:'退料数量',key:'quantity'},{title:'单位',key:'unit'},{title:'原因',dataIndex:'reason'},{title:'操作人',key:'returnedBy'},{title:'时间',dataIndex:'returnedAt'}]">
        <template #bodyCell="{column,record:ret}">
          <template v-if="column.key==='material'">{{items.find(i=>i.id===ret.issueItemId)?formulaName(items.find(i=>i.id===ret.issueItemId)!):'历史出库明细'}}</template>
          <ReadReference v-else-if="column.key==='lot'" field="materialLotId" :value="items.find(i=>i.id===ret.issueItemId)?.materialLotId"/>
          <template v-else-if="column.key==='quantity'">{{formatQty(ret.quantity)}}</template>
          <ReadReference v-else-if="column.key==='unit'" field="unitId" :value="ret.unitId"/>
          <ReadReference v-else-if="column.key==='returnedBy'" field="userId" :value="ret.returnedBy"/>
          <template v-else>{{ret[column.dataIndex]??'—'}}</template>
        </template>
      </a-table>
    </a-card>

    <footer v-if="edit" class="t2-form-actions">
      <a-button type="primary" :disabled="!editable||requestPending||(create&&!materialRequestId)" :loading="busy" @click="save()">保存出库单</a-button>
      <a-button @click="router.push({path:'/wms/issues',query:route.query})">取消</a-button>
    </footer>

    <a-card v-else-if="record?.status==='DRAFT'&&auth.can('wms:issue:confirm')" title="受控操作" class="form-section">
      <div class="master-form"><label class="form-full-row"><span class="form-field-label">操作原因 <span aria-hidden="true">*</span></span><textarea v-model="reason" class="master-native-input" aria-label="操作原因" maxlength="1000"/></label></div>
      <div class="controlled-actions"><a-button type="primary" :loading="busy" :disabled="conflict" @click="save('confirm')">确认出库</a-button></div>
    </a-card>

    <a-modal v-model:open="lineModalOpen" centered :width="680" :mask-closable="false" :closable="!lineChecking" :keyboard="!lineChecking" title="配批并填写出库信息">
      <a-alert v-if="lineModalErrors.length" type="error" show-icon style="margin-bottom:12px" :message="`请修正 ${lineModalErrors.length} 项校验错误`" :description="lineModalErrors.join('；')"/>
      <div class="master-form modal-form-single">
        <label><span class="form-field-label">物料名称</span><span class="master-read-value"><b>{{formulaName(lineDraft)}}</b>（规格：{{formulaSpec(lineDraft)}}）</span></label>
        <label v-if="lineDraft.requestedQty"><span class="form-field-label">领料需求</span><span class="master-read-value">申请 {{formatQty(lineDraft.requestedQty)}} · 已发 {{formatQty(lineDraft.alreadyIssuedQty||'0')}} · <b class="remain-num">剩余待发 {{formatQty(lineDraft.remainingQty)}}</b> <ReadReference field="unitId" :value="lineDraft.requestUnitId||lineDraft.unitId" :name="lineDraft.requestUnitName"/> · 本单尚可配 {{draftUnallocated?formatQty(draftUnallocated):'待核对换算'}}</span></label>
        <label>
          <span class="form-field-label">物料批次 <span aria-hidden="true">*</span></span>
          <div class="wms-batch-choice">
            <a-select :value="lineDraft.materialLotId||undefined" aria-label="物料批次" :loading="draftLotLoading" :disabled="lineChecking||draftLotLoading||!auth.can('wms:inventory:view')" show-search option-filter-prop="label" placeholder="本物料已放行可用批次（近效期优先）" :not-found-content="draftLotLoading?'正在读取批次…':draftLotError?'读取失败，请重试':'暂无已放行可用批次'" @change="onDraftLotChange">
              <a-select-option v-if="lineDraft.materialLotId&&!draftEligibleLots.some(l=>l.lotId===lineDraft.materialLotId)" :value="lineDraft.materialLotId" disabled>当前已绑定批次（不在本次可用候选中）</a-select-option>
              <a-select-option v-for="l in draftEligibleLots" :key="l.lotId" :value="l.lotId" :label="l.lotNo+' '+l.locationSummary">
                {{l.lotNo}} ｜ 效期 {{l.expiryDate}} ｜ {{l.locationSummary}} ｜ 可用 {{formatQty(l.availableQty)}} {{l.unitName}}<template v-if="reservationHint(lineDraft,l.lotId)"> ｜ {{reservationHint(lineDraft,l.lotId)}}</template>
              </a-select-option>
            </a-select>
            <p v-if="draftLotError" role="alert" class="sub-line">{{draftLotError}}</p>
            <p v-else-if="!draftLotLoading&&!draftEligibleLots.length" class="sub-line">暂无通过资格核对的可用批次。请核对有效放行、到期/复验日期、调查状态及库存后重试。</p>
            <a-button v-if="draftLotError||!draftLotLoading&&!draftEligibleLots.length" type="link" :disabled="draftLotLoading||!auth.can('wms:inventory:view')" @click="loadEligibleLotsForMaterials([materialIdFor(lineDraft)],mainBatchId)">重新读取候选批次</a-button>
          </div>
        </label>
        <label><span class="form-field-label">本次出库量 <span aria-hidden="true">*</span></span><input v-model="lineDraft.issuedQty" :disabled="lineChecking" class="master-native-input" aria-label="本次出库量" :placeholder="'大于 0，最多 6 位小数；按申请单位核对本单累计'"/></label>
        <label><span class="form-field-label">出库单位 <span aria-hidden="true">*</span></span><ProcessLookup v-if="auth.can('master:uom:view')" v-model="lineDraft.unitId" :disabled="lineChecking" resource="units" label="出库单位"/><ReadReference v-else field="unitId" :value="lineDraft.unitId" :name="lineDraft.requestUnitName"/></label>
      </div>
      <a-alert v-if="conversionError" type="warning" :message="'换算资料读取失败：'+conversionError"><template #action><a-button @click="loadUnitRules">重新读取换算资料</a-button></template></a-alert>
      <template #footer>
        <a-button type="primary" :loading="lineChecking" :disabled="draftLotLoading||lineChecking" @click="confirmLineModal">确定</a-button>
        <a-button :disabled="lineChecking" @click="lineModalOpen=false">取消</a-button>
      </template>
    </a-modal>

    <a-modal :open="removeIndex!==null" centered :width="420" :mask-closable="false" title="确认移除未保存明细" @cancel="removeIndex=null">
      <p>确定移除该条未保存出库明细吗？已保存受控记录保持不可物理删除。</p>
      <template #footer>
        <a-button type="primary" danger @click="confirmRemoveLine">确认移除</a-button>
        <a-button @click="removeIndex=null">取消</a-button>
      </template>
    </a-modal>
  </main>
</template>

<style scoped>
.wms-batch-choice{width:100%;min-width:0}.wms-batch-choice :deep(.ant-select){width:100%}
.wms-auto-no{color:#64748b;font-style:italic}
.wms-t2-table{width:100%;border-collapse:collapse}
.wms-t2-table th,.wms-t2-table td{padding:11px 10px;border-bottom:1px solid #edf2f7;text-align:left;font-size:13px;vertical-align:middle}
.wms-t2-table th{background:#f7faff;color:#465e78;font-weight:600;white-space:nowrap}
.wms-t2-table .num{font-variant-numeric:tabular-nums;white-space:nowrap}
.wms-t2-table .ops{display:flex;gap:8px;align-items:center;white-space:nowrap}
.sub-line{display:block;font-size:12px;color:#64748b;margin-top:2px}
.remain-num{color:var(--ant-color-primary,#1677ff)}
.wms-empty{text-align:center;color:#64748b;padding:24px!important}
.modal-form-single{grid-template-columns:1fr!important}
.modal-form-single .master-read-value{text-align:left}
.controlled-actions{display:flex;justify-content:flex-end;margin-top:16px}
</style>