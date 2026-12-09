import {defineComponent,h,nextTick,ref} from 'vue'
import {render,cleanup} from '@testing-library/vue'
import {afterEach,expect,it} from 'vitest'
import {useImmediateModalFocus} from './useImmediateModalFocus'

afterEach(()=>{cleanup();document.body.replaceChildren()})
function harness(){
 const open=ref(false)
 let focus:ReturnType<typeof useImmediateModalFocus>
 const view=render(defineComponent({setup(){
  focus=useImmediateModalFocus(()=>open.value)
  return ()=>open.value?h('div',{class:focus.wrapClass},[h('button',{class:'ant-modal-close'},'关闭检验详情')]):null
 }}))
 return {open,view,get focus(){return focus!}}
}
function trigger(label='查看标签外观检验详情'){
 const button=document.createElement('button');button.textContent=label;document.body.append(button);button.focus();return button
}
it('captures the trigger before animation and contains focus as soon as content mounts',async()=>{
 const modal=harness(),origin=trigger()
 modal.open.value=true
 const tab=new KeyboardEvent('keydown',{key:'Tab',bubbles:true,cancelable:true})
 origin.dispatchEvent(tab)
 expect(tab.defaultPrevented).toBe(true)
 await nextTick()
 const close=document.querySelector('.ant-modal-close')
 expect(document.activeElement).toBe(close)
 origin.focus();expect(document.activeElement).toBe(close)
 modal.open.value=false;await nextTick();modal.focus.afterClose()
 expect(document.activeElement).toBe(origin)
})
it('restores a nested evidence dialog to its parent without stealing the child focus',async()=>{
 const parent=harness(),child=harness(),origin=trigger()
 parent.open.value=true;await nextTick()
 const parentClose=document.activeElement
 child.open.value=true;await nextTick()
 expect(document.activeElement?.closest('.'+child.focus.wrapClass)).not.toBeNull()
 child.open.value=false;await nextTick();child.focus.afterClose()
 expect(document.activeElement).toBe(parentClose)
 parent.open.value=false;await nextTick();parent.focus.afterClose()
 expect(document.activeElement).toBe(origin)
})
it('ignores stale close callbacks after reopening and removes guards on unmount',async()=>{
 const modal=harness(),origin=trigger()
 modal.open.value=true;await nextTick()
 modal.open.value=false;modal.open.value=true;await nextTick();modal.focus.afterClose()
 expect(document.activeElement?.closest('.'+modal.focus.wrapClass)).not.toBeNull()
 modal.view.unmount();origin.focus();expect(document.activeElement).toBe(origin)
 const tab=new KeyboardEvent('keydown',{key:'Tab',bubbles:true,cancelable:true});origin.dispatchEvent(tab)
 expect(tab.defaultPrevented).toBe(false)
})
