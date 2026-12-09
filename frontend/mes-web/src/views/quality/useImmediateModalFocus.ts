import {nextTick,onScopeDispose,useId,watch} from 'vue'

// Only the topmost incoming-document dialog owns focus, including its animation.
const activeDialogs:object[]=[]

export function useImmediateModalFocus(isOpen:()=>boolean){
 const owner={}
 const wrapClass=`incoming-focus-${useId().replace(/[^a-zA-Z0-9_-]/g,'-')}`
 let trigger:HTMLElement|null=null
 let disposed=false
 const top=()=>activeDialogs[activeDialogs.length-1]===owner
 const wrapper=()=>document.getElementsByClassName(wrapClass)[0] as HTMLElement|undefined
 function focusInside(){
  const root=wrapper()
  if(!top()||!root||root.contains(document.activeElement))return
  root.querySelector<HTMLElement>('.ant-modal-close')?.focus({preventScroll:true})
 }
 function keepFocus(event:FocusEvent){
  if(top()&&wrapper()&&!wrapper()!.contains(event.target as Node))focusInside()
 }
 function guardTab(event:KeyboardEvent){
  if(!top()||event.key!=='Tab')return
  const root=wrapper()
  if(!root||!root.contains(document.activeElement)){
   event.preventDefault()
   focusInside()
  }
  // Once inside, Ant's existing sentinels handle forward/reverse cycling.
 }
 function release(){
  const index=activeDialogs.indexOf(owner)
  if(index>=0)activeDialogs.splice(index,1)
  document.removeEventListener('focusin',keepFocus,true)
  document.removeEventListener('keydown',guardTab,true)
 }
 function afterClose(){
  if(isOpen())return
  const returnTo=trigger
  trigger=null
  release()
  if(returnTo?.isConnected)returnTo.focus({preventScroll:true})
 }
 watch(isOpen,open=>{
  if(!open)return // Keep containment throughout the closing animation.
  if(!activeDialogs.includes(owner)){
   trigger=document.activeElement instanceof HTMLElement?document.activeElement:null
   activeDialogs.push(owner)
   document.addEventListener('focusin',keepFocus,true)
   document.addEventListener('keydown',guardTab,true)
  }
  void nextTick().then(()=>{if(!disposed&&isOpen())focusInside()})
 },{flush:'sync'})
 onScopeDispose(()=>{disposed=true;release();trigger=null})
 return {wrapClass,afterClose}
}
