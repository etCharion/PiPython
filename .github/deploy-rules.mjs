import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'

const project = 'projects/bmackethepie'
const release = project + '/releases/cloud.firestore'
const token = process.env.RULES_TOKEN
if (!token) throw new Error('Missing Rules access token')

async function api(path, method = 'GET', body) {
  if (!path.startsWith(project + '/')) throw new Error('Unexpected rules project')
  const response = await fetch('https://firebaserules.googleapis.com/v1/' + path, {
    method, redirect: 'error', signal: AbortSignal.timeout(30000),
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  })
  const data = await response.json()
  if (!response.ok) throw new Error(method + ' ' + path + ' ' + response.status + ' ' + data.error?.message)
  return data
}

const normalize = text => text.replace(/\r\n/g, '\n').trim()
const content = readFileSync('firestore.rules', 'utf8')
const matches = ({source}) => source.files.length === 1 &&
  normalize(source.files[0].content) === normalize(content)
const active = async () => (await api(release)).rulesetName
const previous = await active()
console.log('Active ruleset', previous)
if (!matches(await api(previous))) {
  const {name} = await api(project + '/rulesets', 'POST', {
    source: { files: [{name: 'firestore.rules', content}] }
  })
  if (!matches(await api(name)) || await active() !== previous) {
    throw new Error('Rules changed during deployment')
  }
  await api(release, 'PATCH', {
    release: {name: release, rulesetName: name}, updateMask: 'rulesetName'
  })
  if (await active() !== name || !matches(await api(name))) throw new Error('Release verification failed')
  console.log('Published', name)
}
console.log('Verified cloud.firestore SHA256', createHash('sha256').update(normalize(content)).digest('hex'))
