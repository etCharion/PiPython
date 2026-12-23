import {describe,expect,it} from 'vitest'
import {changeSecrets,checkSecret,refusedKey,secretHelper,secretLabels} from './secretFile'
import {secretKeys} from './picar'

const link=(answer:string,sent:string[]=[])=>({task:async(...all:string[])=>{sent.push(...all);return '@@PIE {"ready": true}\n'+answer}})
describe('Klíče v Raspberry Pi',()=>{
  it('klíč posílá jen jako vstup, nikdy v programu',async()=>{
    const sent:string[]=[]
    expect(await changeSecrets(link('@@PIE {"names": ["MISTRAL_API_KEY", "moje"]}\n',sent),{MISTRAL_API_KEY:'tajny-klic-123'})).toEqual(['MISTRAL_API_KEY'])
    expect(sent[0]).toBe(secretHelper)
    expect(sent.slice(0,2).join()).not.toContain('tajny')
    expect(JSON.parse(sent[2])).toEqual({put:{MISTRAL_API_KEY:'tajny-klic-123'},drop:[]})
    // The service brakes the wheels after programs that mention the libraries of the car.
    expect(secretHelper).not.toMatch(/picarx|robot_hat/)
  })
  it('vysvětlí poškozený soubor, cizí soubor i nečekaný konec',async()=>{
    await expect(changeSecrets(link('@@PIE {"fail": "broken"}\n'))).rejects.toThrow('nic se nezměnilo')
    await expect(changeSecrets(link('@@PIE {"fail": "PermissionError"}\n'))).rejects.toThrow('sudo')
    await expect(changeSecrets(link(''))).rejects.toThrow('nepodařilo')
  })
  it('přijme klíč i s okolním zápisem a odmítne zjevný omyl',()=>{
    for(const text of ['abcdefgh1234',' abcdefgh1234\n','MISTRAL_API_KEY = "abcdefgh1234"'])expect(checkSecret(text)).toBe('abcdefgh1234')
    for(const text of ['','krátký','abcd efgh 1234','abcdefgh"1234'])expect(()=>checkSecret(text)).toThrow()
    for(const key of secretKeys)expect(secretLabels[key],key).toBeTruthy()
  })
  it('odmítnutý klíč pozná ve výpisu, ale ne v běžné odpovědi',()=>{
    for(const text of ['Error: 401 - {"detail":"Unauthorized"}','Invalid API Key','API key not set'])expect(refusedKey(text),text).toBe(true)
    for(const text of ['Do školy chodí 401 dětí.','Klíč je pod rohožkou.','Traceback (most recent call last):\n 401 Unauthorized'])expect(refusedKey(text),text).toBe(false)
  })
})
