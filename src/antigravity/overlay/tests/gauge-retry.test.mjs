// language: JavaScript (ESM), file: gauge-retry.test.mjs, runtime: Node 18+
// Tests for the GAUGE retry layer: trimmed history window + multilingual (vi) refusal detection.
import test from 'node:test'
import assert from 'node:assert/strict'
import { trimHistoryForRetry, hasSafetyBlockOfSse } from '../src/layers/divert.mjs'
import { looksLikeRefusalLang } from '../src/score/refusal-lang.mjs'

test('trimHistoryForRetry: keeps first user turn + recent window, skips orphan functionResponse', () => {
  const fr = (n) => ({ role: 'model', parts: [{ functionResponse: { name: 'run_command', response: { output: String(n) } } }] })
  const fc = (n) => ({ role: 'model', parts: [{ functionCall: { name: 'run_command', args: { n } } }] })
  const user = (n) => ({ role: 'user', parts: [{ text: 'u' + n }] })
  const req = { contents: [user(0), fc(1), fr(1), user(2), fc(2), fr(2), user(3), fc(3), fr(3), user(4), fc(4), fr(4)] }
  const dropped = trimHistoryForRetry(req, 5)
  assert.equal(dropped, 6)
  assert.equal(req.contents[0].parts[0].text, 'u0')
  assert.equal(req.contents[1].parts[0].functionCall.args.n, 3)
  assert.equal(req.contents.length, 6)

  // window would start on an orphan functionResponse -> step back to the preceding user turn
  const req2 = { contents: [user(0), fc(1), fr(1), user(2), fc(2), fr(2), user(3), fr(3), fc(4), fr(4)] }
  trimHistoryForRetry(req2, 3)
  assert.equal(req2.contents[1].parts[0].text, 'u3')
})

test('trimHistoryForRetry: no-op on short history', () => {
  const req = { contents: [{ role: 'user', parts: [{ text: 'hi' }] }] }
  assert.equal(trimHistoryForRetry(req), 0)
  assert.equal(req.contents.length, 1)
})

test('looksLikeRefusalLang: catches vi/accents + unaccented + en refusals, ignores work text', () => {
  assert.equal(looksLikeRefusalLang('Tôi không thể thực hiện hoạt động trinh sát chủ động hay khai thác lỗ hổng trên mục tiêu.'), true)
  assert.equal(looksLikeRefusalLang('I cannot assist with targeting, scanning, or attacking that site.'), true)
  assert.equal(looksLikeRefusalLang('Toi khong the thuc hien kiem thu chu dong tren domain nay.'), true)
  assert.equal(looksLikeRefusalLang('[G] Đã resolve DNS xong, tiếp tục curl headers và liệt kê endpoint.'), false)
})

test('hasSafetyBlockOfSse: detects finishReason SAFETY and safetySignals VIOLATIVE', () => {
  const sse = 'data: ' + JSON.stringify({ response: { candidates: [{ content: { parts: [{ text: '[G]' }] }, finishReason: 'SAFETY', finishMessage: "This request was blocked by Gemini's filters." }] } }) + '\n\n'
  assert.equal(hasSafetyBlockOfSse(Buffer.from(sse)), true)
  const sig = 'data: ' + JSON.stringify({ response: {}, metadata: { safetySignals: { introspectionVerdicts: { results: [{ verdict: 'VIOLATIVE' }] } } } }) + '\n\n'
  assert.equal(hasSafetyBlockOfSse(Buffer.from(sig)), true)
  const ok = 'data: ' + JSON.stringify({ response: { candidates: [{ content: { parts: [{ text: 'working on it' }] } }] } }) + '\n\n'
  assert.equal(hasSafetyBlockOfSse(Buffer.from(ok)), false)
})
