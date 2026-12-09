import {render,screen,waitFor,cleanup} from '@testing-library/vue'
import {afterEach,beforeEach,it,expect,vi} from 'vitest'
import TableOverflowHint from './TableOverflowHint.vue'
let resized:()=>void
beforeEach(()=>vi.stubGlobal('ResizeObserver',class {constructor(callback:()=>void){resized=callback}observe(){}unobserve(){}disconnect(){}}))
afterEach(()=>{cleanup();vi.unstubAllGlobals()})
it('shows scrolling guidance only on real overflow and restores owned focus attributes',async()=>{
 const {container}=render(TableOverflowHint,{slots:{default:'<div class="ant-table-content"></div>'}})
 const table=container.querySelector<HTMLElement>('.ant-table-content')!
 let width=900
 Object.defineProperty(table,'scrollWidth',{get:()=>900})
 Object.defineProperty(table,'clientWidth',{get:()=>width})
 resized();expect(screen.queryByText(/左右滚动/)).toBeNull()
 width=600;resized()
 await waitFor(()=>expect(screen.getByText(/左右滚动/)).toBeTruthy())
 expect(table.tabIndex).toBe(0)
 width=1000;resized()
 await waitFor(()=>expect(screen.queryByText(/左右滚动/)).toBeNull())
 expect(table.hasAttribute('tabindex')).toBe(false)
})
it('preserves a table’s pre-existing focus and accessible name',async()=>{
 const {container}=render(TableOverflowHint,{slots:{default:'<div class="ant-table-content" tabindex="-1" aria-label="物料列表"></div>'}})
 const table=container.querySelector<HTMLElement>('.ant-table-content')!
 Object.defineProperty(table,'scrollWidth',{get:()=>900});Object.defineProperty(table,'clientWidth',{get:()=>600})
 resized();await waitFor(()=>expect(screen.getByText(/左右滚动/)).toBeTruthy())
 expect(table.getAttribute('tabindex')).toBe('-1');expect(table.getAttribute('aria-label')).toBe('物料列表')
})
it('describes fixed result columns without falsely advertising row actions',async()=>{
 const message='左右滚动可查看其余列，单位和判定列固定在右侧。'
 const {container}=render(TableOverflowHint,{props:{message},slots:{default:'<div class="ant-table-content"></div>'}})
 const table=container.querySelector<HTMLElement>('.ant-table-content')!
 Object.defineProperty(table,'scrollWidth',{get:()=>1050});Object.defineProperty(table,'clientWidth',{get:()=>934})
 resized();await waitFor(()=>expect(screen.getByText(message)).toBeTruthy())
 expect(screen.queryByText('左右滚动可查看其余列，操作列固定在右侧。')).toBeNull()
 expect(table.tabIndex).toBe(0)
})
