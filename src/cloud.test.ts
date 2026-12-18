import { expect, it } from 'vitest'
import { parseFirebaseConfig } from './cloud'

const config = {apiKey:'demo',authDomain:'demo.firebaseapp.com',projectId:'demo',appId:'demo-app'}
const json = JSON.stringify(config, null, 2)

it('načte celý objekt Firebase i samotná pole z GitHub Actions', () => {
  expect(parseFirebaseConfig(json)).toEqual(config)
  expect(parseFirebaseConfig(json.slice(1,-1).replaceAll('\n','\r\n'))).toEqual(config)
})

it('odmítne přiřazení JavaScriptu v konfiguraci', () => {
  expect(() => parseFirebaseConfig('const firebaseConfig = ' + json)).toThrow()
})
