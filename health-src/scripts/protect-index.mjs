#!/usr/bin/env node
// Encrypts the self-contained privacy build for static GitHub Pages hosting.
// The password is read only from the process environment and is never written.

import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { webcrypto } from 'node:crypto'
import { loginTemplate } from './login-template.mjs'

const password = process.env.LABS_PASSWORD || ''
if (!/^\d{7}$/.test(password) && password.length < 16) {
  throw new Error('LABS_PASSWORD must contain seven digits or at least 16 characters. Do not commit it.')
}

const root = resolve(process.cwd())
const sourcePath = resolve(root, 'dist-protected/index.html')
const outputDir = resolve(root, '../health')
const outputPath = resolve(outputDir, 'index.html')
const originalHtml = readFileSync(process.env.LABS_SOURCE_STDIN === '1' ? 0 : sourcePath, 'utf8')
// Reuse only the self-contained favicon from the app, including on the locked gate.
const favicon = originalHtml.match(/<link\b(?=[^>]*\brel="icon")(?=[^>]*\bhref="data:image\/svg\+xml,)[^>]*>/i)?.[0] || ''
const gate = loginTemplate(favicon, root)

if (/\b(?:src|href)=["'][^"']+\.(?:js|css|json|xlsx|woff2?)/i.test(originalHtml)) {
  throw new Error('Protected build is not self-contained; refusing to encrypt a page with public asset references.')
}

const encoder = new TextEncoder()
const decoder = new TextDecoder()
const salt = webcrypto.getRandomValues(new Uint8Array(16))
const iv = webcrypto.getRandomValues(new Uint8Array(12))
const iterations = 600_000
const baseKey = await webcrypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveKey'])
const key = await webcrypto.subtle.deriveKey(
  { name: 'PBKDF2', salt, iterations, hash: 'SHA-256' },
  baseKey,
  { name: 'AES-GCM', length: 256 },
  false,
  ['encrypt', 'decrypt'],
)
const cipher = new Uint8Array(await webcrypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, encoder.encode(originalHtml)))
const roundTrip = decoder.decode(await webcrypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, cipher))
if (roundTrip !== originalHtml) throw new Error('Encryption round-trip verification failed.')
const b64 = (bytes) => Buffer.from(bytes).toString('base64')

const payload = { v: 2, kdf: 'PBKDF2-SHA256', cipher: 'AES-256-GCM', iterations, salt: b64(salt), iv: b64(iv), data: b64(cipher) }
const wrapper = `<!doctype html>
<html lang="es"><head>
<meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="robots" content="noindex,nofollow,noarchive,nosnippet,noimageindex"><meta name="referrer" content="no-referrer">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' 'wasm-unsafe-eval'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; worker-src blob:; connect-src 'none'; media-src data: blob:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'">
<title>Historial médico | Acceso privado</title>
${favicon}
${gate.style}
</head><body>${gate.body}
<script>
const payload=${JSON.stringify(payload)};
function decodeBase64(value){
  if(Uint8Array.fromBase64) return Uint8Array.fromBase64(value);
  const binary=atob(value), bytes=new Uint8Array(binary.length);
  for(let i=0;i<binary.length;i++) bytes[i]=binary.charCodeAt(i);
  return bytes;
}
const ciphertext=decodeBase64(payload.data);
async function decryptPage(password){
  const material=await crypto.subtle.importKey('raw',new TextEncoder().encode(password),'PBKDF2',false,['deriveKey']);
  const key=await crypto.subtle.deriveKey({name:'PBKDF2',salt:decodeBase64(payload.salt),iterations:payload.iterations,hash:'SHA-256'},material,{name:'AES-GCM',length:256},false,['decrypt']);
  const bytes=await crypto.subtle.decrypt({name:'AES-GCM',iv:decodeBase64(payload.iv)},key,ciphertext);
  return new TextDecoder().decode(bytes);
}
window.decryptPage=decryptPage;
</script>
${gate.inputScript}
</body></html>`

rmSync(outputDir, { recursive: true, force: true })
mkdirSync(outputDir, { recursive: true })
writeFileSync(outputPath, wrapper, { encoding: 'utf8', mode: 0o600 })
console.log(`[protect-index] wrote encrypted single-file release: ${outputPath}`)
