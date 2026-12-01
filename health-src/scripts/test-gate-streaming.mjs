// Exercise the shipped gate in parser order with a disposable encrypted fixture.
import assert from 'node:assert/strict'
import { createCipheriv, pbkdf2Sync, randomBytes, webcrypto } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { createContext, runInContext } from 'node:vm'

const html = readFileSync(new URL('../../health/index.html', import.meta.url), 'utf8')
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)]
const bootstrap = scripts.find(match => match[1].includes('window.decryptPage='))
const input = scripts.find(match => match[1].includes('gate-input'))
assert.ok(html.indexOf('role="status"') < bootstrap.index)
assert.ok(bootstrap.index < input.index, 'Only mount the interactive field after its payload is ready')

const code = randomBytes(8).toString('hex')
const salt = randomBytes(16), iv = randomBytes(12)
const cipher = createCipheriv('aes-256-gcm', pbkdf2Sync(code, salt, 10, 32, 'sha256'), iv)
const sealed = Buffer.concat([cipher.update('opened'), cipher.final(), cipher.getAuthTag()])
const payload = {iterations:10, salt:salt.toString('base64'), iv:iv.toString('base64'), data:sealed.toString('base64')}
const window = {}
const context = createContext({window, crypto:webcrypto, TextEncoder, TextDecoder, atob})
const verifier = bootstrap[1].replace(/const payload=.*?;\n/, () => 'const payload=' + JSON.stringify(payload) + ';\n')
runInContext(verifier, context)
assert.equal(await window.decryptPage(code), 'opened')
await assert.rejects(window.decryptPage(code + 'x'), {name:'OperationError'})
assert.equal(await window.decryptPage(code), 'opened')
console.log('PASS: loading status, verifier before input, valid entry without a load event, rejection and retry.')
