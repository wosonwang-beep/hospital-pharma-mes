// WMS quantities remain decimal strings. This follows the existing BigInt
// comparison pattern in production/quality and the lossless display rule in
// receiptLiveRuntime, without importing that API/store runtime into arithmetic.
export interface WmsConversion {fromUnitId:string;toUnitId:string;materialId?:string|null;factor:string}
interface Decimal {coefficient:bigint;scale:number}
function decimal(value:unknown):Decimal {
 const raw=String(value??'').trim()
 if(!/^-?\d+(?:\.\d+)?$/.test(raw))throw Error('数量格式无效，请使用不含千分位的十进制数')
 const negative=raw.startsWith('-'),[whole,fraction='']=(negative?raw.slice(1):raw).split('.')
 return {coefficient:BigInt((negative?'-':'')+(whole||'0')+fraction),scale:fraction.length}
}
function plain({coefficient,scale}:Decimal):string {
 if(coefficient===0n)return '0'
 const negative=coefficient<0n,raw=(negative?-coefficient:coefficient).toString().padStart(scale+1,'0')
 const value=scale?raw.slice(0,-scale)+'.'+raw.slice(-scale):raw
 return (negative?'-':'')+(value.includes('.')?value.replace(/0+$/,'').replace(/\.$/,''):value)
}
function scaled(value:Decimal,scale:number){return value.coefficient*10n**BigInt(scale-value.scale)}
export function formatWmsQuantity(value:unknown,options:{grouping?:boolean;empty?:string}={}):string {
 if(value===null||value===undefined||String(value).trim()==='')return options.empty??'—'
 let raw:string
 try{raw=plain(decimal(value))}catch{return String(value)}
 if(options.grouping===false)return raw
 const [whole,fraction]=raw.split('.')
 return whole!.replace(/\B(?=(\d{3})+(?!\d))/g,',')+(fraction?'.'+fraction:'')
}
export function compareWmsQuantity(a:unknown,b:unknown):number {
 const x=decimal(a),y=decimal(b),scale=Math.max(x.scale,y.scale),left=scaled(x,scale),right=scaled(y,scale)
 return left===right?0:left<right?-1:1
}
export function addWmsQuantities(values:unknown[]):string {
 const rows=values.map(decimal),scale=rows.reduce((n,v)=>Math.max(n,v.scale),0)
 return plain({coefficient:rows.reduce((n,v)=>n+scaled(v,scale),0n),scale})
}
export function subtractWmsQuantity(a:unknown,b:unknown):string {
 const x=decimal(a),y=decimal(b),scale=Math.max(x.scale,y.scale)
 return plain({coefficient:scaled(x,scale)-scaled(y,scale),scale})
}
export function isPositiveWmsQuantity(value:unknown):boolean {
 const raw=String(value??'')
 return /^\d{1,12}(?:\.\d{1,6})?$/.test(raw)&&compareWmsQuantity(raw,'0')>0
}
export function convertWmsQuantity(value:unknown,from:string,to:string,material:string,rules:WmsConversion[],targetScale=6):string {
 if(!from||!to)throw Error('请选择完整的数量单位')
 let factor='1'
 if(from!==to){
  const pairs=rules.filter(r=>String(r.fromUnitId)===String(from)&&String(r.toUnitId)===String(to))
  const own=pairs.filter(r=>r.materialId!=null&&String(r.materialId)===String(material))
  const general=pairs.filter(r=>r.materialId==null||r.materialId==='')
  const matched=own.length?own:general
  if(matched.length!==1)throw Error('未取得唯一有效的直接换算规则，请使用申请单位或核对单位换算资料')
  factor=matched[0]!.factor
 }
 const input=decimal(value),rate=decimal(factor)
 if(rate.coefficient<=0n)throw Error('单位换算系数必须大于 0')
 const result=plain({coefficient:input.coefficient*rate.coefficient,scale:input.scale+rate.scale})
 const [whole,fraction='']=result.replace(/^-/,'').split('.')
 if(!Number.isInteger(targetScale)||targetScale<0||fraction.length>Math.min(6,targetScale))throw Error('单位换算会损失精度，请调整数量或使用申请单位')
 if(whole!.length>12)throw Error('换算数量超过台账容量')
 return result
}
