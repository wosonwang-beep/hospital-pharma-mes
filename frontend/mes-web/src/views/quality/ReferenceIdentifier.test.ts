import {render,screen,fireEvent,cleanup} from '@testing-library/vue'
import {afterEach,it,expect} from 'vitest'
import ReferenceIdentifier from './ReferenceIdentifier.vue'
afterEach(cleanup)
const requestNo='IR-4871f64a30c846e1bd6699c67db9605a'
const sampleNo='SP-a02e2b1c5e664147b25951e49b3c62b7'
const options={global:{stubs:{AButton:{template:'<button><slot/></button>'}}}}
it('keeps the full existing request identifier available and preserves navigation',async()=>{
 const {container,emitted}=render(ReferenceIdentifier,{...options,props:{value:requestNo,linked:true}})
 const link=screen.getByRole('button',{name:requestNo})
 expect(link.textContent).toBe('IR-4871f64a30c…b9605a')
 expect(container.querySelector('.full-identifier')?.textContent).toBe(requestNo)
 expect(container.querySelector('details')?.open).toBe(false)
 await fireEvent.click(screen.getByText('完整编号'))
 expect(container.querySelector('details')?.open).toBe(true)
 await fireEvent.click(screen.getByText('完整编号'))
 expect(container.querySelector('details')?.open).toBe(false)
 await fireEvent.click(link);expect(emitted().open).toHaveLength(1)
})
it('keeps an unreadable reference non-navigable and resets disclosure on source change',async()=>{
 const {container,rerender}=render(ReferenceIdentifier,{...options,props:{value:requestNo}})
 expect(screen.queryByRole('button')).toBeNull()
 await fireEvent.click(screen.getByText('完整编号'))
 await rerender({value:sampleNo})
 expect(container.querySelector('details')?.open).toBe(false)
 expect(container.querySelector('.full-identifier')?.textContent).toBe(sampleNo)
 await rerender({value:'—'})
 expect(container.querySelector('details')).toBeNull()
 expect(container.textContent).toContain('—')
})
