import test from 'node:test'
import assert from 'node:assert/strict'
import nodemailer from 'nodemailer'
import { POST } from '../app/api/contact/route.ts'
import { getLanguages } from '../lib/github.ts'

const valid = { name: 'Ada', email: 'ada@example.org', message: 'Hello from a test' }
process.env.TRUST_PROXY = '1'
let sequence = 0
async function post(data, ip = '192.0.2.' + ++sequence, headers = {}) {
  const response = await POST(
    new Request('http://localhost/api/contact', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-real-ip': ip, ...headers },
      body: typeof data === 'string' ? data : JSON.stringify(data),
    }),
  )
  const result = await response.json()
  assert.equal(response.headers.get('cache-control'), 'no-store')
  if (response.status === 429) assert.equal(response.headers.get('retry-after'), '60')
  assert.equal(result.sent === true, response.status === 200)
  return response.status
}

test('invalid JSON, fields and honeypot cannot send mail', async (t) => {
  const mock = t.mock.method(nodemailer, 'createTransport', () => {
    throw Error('Unexpected transport')
  })
  for (const data of [
    '{',
    {},
    { ...valid, email: 'bad' },
    { ...valid, message: '  ' },
    { ...valid, bot_field: 'spam' },
  ]) {
    assert.equal(await post(data), 400)
  }
  assert.equal(mock.mock.callCount(), 0)
})
test('missing SMTP fails and the fourth request is limited', async (t) => {
  t.mock.method(nodemailer, 'createTransport', () => {
    throw Error('No transport expected')
  })
  delete process.env.SMTP_EMAIL
  delete process.env.SMTP_PASSWORD
  for (const code of [503, 503, 503, 429]) assert.equal(await post(valid, '192.0.2.101'), code)
})
test('only an accepted message returns success', async (t) => {
  process.env.SMTP_EMAIL = 'owner@example.org'
  process.env.SMTP_PASSWORD = 'mock-only'
  let mode = 'accepted'
  t.mock.method(nodemailer, 'createTransport', () => ({
    async sendMail(options) {
      assert.equal(options.replyTo, valid.email)
      assert.equal(options.subject, 'New portfolio inquiry')
      assert(!options.html.includes('<script>'))
      if (mode === 'failure') throw Error('Mock transport failure')
      return { accepted: mode === 'accepted' ? [options.to] : [] }
    },
  }))
  assert.equal(await post({ ...valid, message: '<script>bad()</script>' }), 400)
  assert.equal(await post({ ...valid, message: 'Test <script>bad()</script>' }), 200)
  mode = 'rejected'
  assert.equal(await post(valid), 502)
  mode = 'failure'
  assert.equal(await post(valid), 500)
})
test('public GitHub data is optional and cached', async (t) => {
  const mock = t.mock.method(globalThis, 'fetch', async () =>
    Response.json([{ html_url: 'repo', language: 'Python' }]),
  )
  assert.equal((await getLanguages()).get('repo'), 'Python')
  assert.equal(mock.mock.calls[0].arguments[1].next.revalidate, 3600)
  assert.equal(mock.mock.calls[0].arguments[1].redirect, 'error')
  mock.mock.mockImplementation(async () => new Response(null, { status: 403 }))
  assert.equal((await getLanguages()).size, 0)
  mock.mock.mockImplementation(async () => {
    throw Error('Offline')
  })
  assert.equal((await getLanguages()).size, 0)
})

test('request envelope and stream limits reject invalid submissions before SMTP', async (t) => {
  const mock = t.mock.method(nodemailer, 'createTransport', () => {
    throw Error('Unexpected transport')
  })
  assert.equal(await post(valid, undefined, { 'content-type': 'text/plain' }), 415)
  assert.equal(await post(valid, undefined, { 'content-encoding': 'gzip' }), 415)
  assert.equal(await post(valid, undefined, { origin: 'https://example.org' }), 403)
  assert.equal(await post(valid, undefined, { 'sec-fetch-site': 'cross-site' }), 403)
  assert.equal(await post(valid, undefined, { 'content-length': '41000' }), 413)
  assert.equal(await post(' '.repeat(40961)), 413)
  for (const invalid of [
    { name: 'A'.repeat(101) },
    { name: 'Ada\nSmith' },
    { occupation: 'a'.repeat(101) },
    { organization: 'a'.repeat(101) },
    { purpose: 'a'.repeat(151) },
    { message: 'a'.repeat(5001) },
    { unexpected: true },
  ])
    assert.equal(await post({ ...valid, ...invalid }), 400)
  assert.equal(mock.mock.callCount(), 0)
})

test('duplicate deliveries are suppressed while pending and after acceptance', async (t) => {
  process.env.SMTP_EMAIL = 'owner@example.org'
  process.env.SMTP_PASSWORD = 'mock-only'
  const ready = Promise.withResolvers()
  const result = Promise.withResolvers()
  const sendMail = t.mock.fn(() => {
    ready.resolve()
    return result.promise
  })
  t.mock.method(nodemailer, 'createTransport', () => ({ sendMail }))
  const submit = () => post(valid, '192.0.2.102', { origin: 'http://localhost' })
  const first = submit()
  await ready.promise
  assert.equal(await submit(), 409)
  result.resolve({ accepted: ['owner@example.org'] })
  assert.equal(await first, 200)
  assert.equal(await submit(), 409)
  assert.equal(sendMail.mock.callCount(), 1)
})

test('untrusted address headers share a quota, failed deliveries can retry', async (t) => {
  delete process.env.TRUST_PROXY
  delete process.env.VERCEL
  process.env.SMTP_EMAIL = 'owner@example.org'
  process.env.SMTP_PASSWORD = 'mock-only'
  const sendMail = t.mock.fn(async () => ({ accepted: [] }))
  t.mock.method(nodemailer, 'createTransport', () => ({ sendMail }))
  for (const code of [502, 502, 502, 429]) assert.equal(await post(valid), code)
  assert.equal(sendMail.mock.callCount(), 3)
})

test('a stalled request is cancelled at its deadline without opening SMTP', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const create = t.mock.method(nodemailer, 'createTransport', () => {
    throw Error('Unexpected transport')
  })
  process.env.TRUST_PROXY = '1'
  let cancelled = false
  const stream = new ReadableStream({ cancel() { cancelled = true } })
  const pending = POST(new Request('http://localhost/api/contact', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-real-ip': '192.0.2.120' },
    body: stream,
    duplex: 'half',
  }))
  t.mock.timers.tick(8000)
  const response = await pending
  assert.equal(response.status, 408)
  assert.equal(response.headers.get('cache-control'), 'no-store')
  assert.equal(cancelled, true)
  assert.equal(create.mock.callCount(), 0)
})
