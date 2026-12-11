import {beforeEach,describe,expect,it,vi} from 'vitest'
import {api} from '../../api/http'
import {dictionaryLabels} from './dictionaryModel'

vi.mock('../../api/http',()=>({api:vi.fn()}))
const option=(value:string,label:string,disabled=false)=>({value,label,disabled,parentId:null})
beforeEach(()=>{vi.mocked(api).mockReset()})

describe('master dictionary labels use the selected-value contract',()=>{
 it('keeps Chinese labels including a Chinese code and reuses one request for duplicate rows',async()=>{
  vi.mocked(api).mockResolvedValue([option('ELECTRONIC_SCALE','电子秤'),option('称量设备','称量设备')])
  expect(await dictionaryLabels('EQUIPMENT_TYPE',['ELECTRONIC_SCALE','ELECTRONIC_SCALE','称量设备'])).toEqual({ELECTRONIC_SCALE:'电子秤','称量设备':'称量设备'})
  expect(api).toHaveBeenCalledTimes(1)
  expect(api).toHaveBeenCalledWith({url:'/dictionary-options/EQUIPMENT_TYPE',params:{selectedValue:'ELECTRONIC_SCALE'}})
 })
 it('resolves a disabled selected type once while retaining its original label',async()=>{
  vi.mocked(api).mockResolvedValueOnce([option('ELECTRONIC_SCALE','电子秤')]).mockResolvedValueOnce([option('ELECTRONIC_SCALE','电子秤'),option('PRODUCTION_SCALE','生产称量设备',true)])
  expect(await dictionaryLabels('EQUIPMENT_TYPE',['ELECTRONIC_SCALE','PRODUCTION_SCALE','PRODUCTION_SCALE'])).toEqual({ELECTRONIC_SCALE:'电子秤',PRODUCTION_SCALE:'生产称量设备'})
  expect(api).toHaveBeenCalledTimes(2)
  expect(api).toHaveBeenLastCalledWith({url:'/dictionary-options/EQUIPMENT_TYPE',params:{selectedValue:'PRODUCTION_SCALE'}})
 })
 it('propagates an options-service failure instead of inventing a label',async()=>{
  vi.mocked(api).mockRejectedValue(new Error('字典服务暂不可用'))
  await expect(dictionaryLabels('ORGANIZATION_TYPE',['WORKSHOP'])).rejects.toThrow('字典服务暂不可用')
 })
})
