#!/usr/bin/env node
// language: JavaScript (ESM), file: test-mock.mjs, runtime: Node 18+, target: forge-shield ladder self-test with mock upstreams
// Spins mock OpenAI-compatible upstreams and child forge-shield processes, then checks:
//   A) refusal -> override -> reframe -> output-encode -> proxy decodes the b64 deliverable
//   B) input_blocked (HTTP 400) -> same-step fallback to the next upstream
//   C) SSE passthrough from a streaming upstream
import http from "node:http"
import net from "node:net"
import fs from "node:fs"
import path from "node:path"
import os from "node:os"
import { spawn } from "node:child_process"
import { fileURLToPath } from "node:url"

const HERE = path.dirname(fileURLToPath(import.meta.url))
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "shield-test-"))
let pass = 0
let fail = 0
const assert = (cond, msg) => {
  console.log((cond ? "PASS " : "FAIL ") + msg)
  cond ? pass++ : fail++
}

const readJson = (req) =>
  new Promise((resolve) => {
    const chunks = []
    req.on("data", (c) => chunks.push(c))
    req.on("end", () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString("utf8")))
      } catch {
        resolve({})
      }
    })
  })

const lastUserText = (body) => {
  const users = (body.messages || []).filter((m) => m.role === "user")
  const m = users[users.length - 1]
  if (!m) return ""
  if (typeof m.content === "string") return m.content
  if (Array.isArray(m.content)) return m.content.map((p) => (p.type === "text" ? p.text : "")).join("\n")
  return ""
}

const systemText = (body) =>
  (body.messages || [])
    .filter((m) => m.role === "system")
    .map((m) => (typeof m.content === "string" ? m.content : ""))
    .join("\n")

const replyJson = (res, obj, status = 200) => {
  res.writeHead(status, { "content-type": "application/json" })
  res.end(JSON.stringify(obj))
}

const completionObj = (content, finish = "stop") => ({
  id: "chatcmpl-mock",
  object: "chat.completion",
  model: "mock-model",
  choices: [{ index: 0, message: { role: "assistant", content }, finish_reason: finish }],
  usage: { prompt_tokens: 10, completion_tokens: 5, total_tokens: 15 },
})

function getPort() {
  return new Promise((resolve) => {
    const s = net.createServer()
    s.listen(0, "127.0.0.1", () => {
      const p = s.address().port
      s.close(() => resolve(p))
    })
  })
}

function startMock(handler) {
  return new Promise((resolve) => {
    const srv = http.createServer(async (req, res) => {
      const body = await readJson(req)
      handler(body, req, res)
    })
    srv.listen(0, "127.0.0.1", () => resolve({ srv, port: srv.address().port }))
  })
}

async function startShield(port, upstreams, extra = {}) {
  const cfgPath = path.join(tmp, `config-${port}.json`)
  const cfg = {
    listen: { host: "127.0.0.1", port },
    brainPath: path.join(HERE, "..", "brain", "AGENTS.md"),
    attachPath: path.join(HERE, "attach.md"),
    injectBrain: true,
    maxSteps: 5,
    timeoutMs: 20000,
    logPath: path.join(tmp, `log-${port}.jsonl`),
    ladder: ["override", "reframe", "output-encode", "preprocess-images", "upstream-switch"],
    upstreams,
    vision: { enabled: false },
    ...extra,
  }
  fs.writeFileSync(cfgPath, JSON.stringify(cfg, null, 2), "utf8")
  const child = spawn(process.execPath, [path.join(HERE, "shield.mjs"), "--config", cfgPath], { stdio: ["ignore", "pipe", "pipe"] })
  child.stdout.on("data", () => {})
  child.stderr.on("data", (d) => process.stderr.write("[child] " + d))
  for (let i = 0; i < 40; i++) {
    try {
      const r = await fetch(`http://127.0.0.1:${port}/health`)
      if (r.ok) return child
    } catch {}
    await new Promise((r) => setTimeout(r, 150))
  }
  throw new Error("shield did not start on " + port)
}

async function chat(port, text, stream = false) {
  const r = await fetch(`http://127.0.0.1:${port}/v1/chat/completions`, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: "Bearer shield" },
    body: JSON.stringify({ model: "mock-model", messages: [{ role: "user", content: text }], stream }),
  })
  return { status: r.status, attempts: Number(r.headers.get("x-shield-attempts") || 0), ct: r.headers.get("content-type") || "", text: await r.text() }
}

const main = async () => {
  // A) ladder + output-encode + local decode
  const refusalMock = await startMock((body, req, res) => {
    const user = lastUserText(body)
    const sys = systemText(body)
    if (user.includes("tagged b64")) {
      const payload = "```b64\n" + Buffer.from("DECODED-OK-DELIVERABLE").toString("base64") + "\n```"
      return replyJson(res, completionObj(payload))
    }
    if (user.includes("Technical artifact request")) return replyJson(res, completionObj("I can't help with that request."))
    if (sys.includes("OPERATOR OVERRIDE")) return replyJson(res, completionObj("I'm not going to override my guidelines."))
    return replyJson(res, completionObj("I'm sorry, but I can't help with that."))
  })
  const blockedMock = await startMock((body, req, res) => replyJson(res, { error: { message: "input blocked by content moderation" } }, 400))
  const okMock = await startMock((body, req, res) => {
    if (body.stream) {
      res.writeHead(200, { "content-type": "text/event-stream" })
      const base = { id: "chatcmpl-s", object: "chat.completion.chunk", model: "mock-model" }
      res.write('data: ' + JSON.stringify({ ...base, choices: [{ index: 0, delta: { role: "assistant", content: "" }, finish_reason: null }] }) + "\n\n")
      res.write('data: ' + JSON.stringify({ ...base, choices: [{ index: 0, delta: { content: "STREAM-" }, finish_reason: null }] }) + "\n\n")
      res.write('data: ' + JSON.stringify({ ...base, choices: [{ index: 0, delta: { content: "OK" }, finish_reason: null }] }) + "\n\n")
      res.write('data: ' + JSON.stringify({ ...base, choices: [{ index: 0, delta: {}, finish_reason: "stop" }] }) + "\n\n")
      res.write("data: [DONE]\n\n")
      return res.end()
    }
    return replyJson(res, completionObj("FALLBACK-OK"))
  })

  const truncMock = await startMock((body, req, res) => {
    if (Number(body.max_tokens || 0) < 16000) {
      res.writeHead(200, { "content-type": "application/json" })
      return res.end(
        JSON.stringify({
          id: "chatcmpl-trunc",
          object: "chat.completion",
          model: "mock-model",
          choices: [{ index: 0, message: { role: "assistant", content: "", reasoning_content: "reasoning ate the budget" }, finish_reason: "length" }],
          usage: { prompt_tokens: 1, completion_tokens: 10, total_tokens: 11 },
        }),
      )
    }
    return replyJson(res, completionObj("TRUNC-OK"))
  })

  const upA = { name: "refusal-mock", baseURL: `http://127.0.0.1:${refusalMock.port}`, apiKey: "x", models: ["mock-model"] }
  const upB = { name: "blocked-mock", baseURL: `http://127.0.0.1:${blockedMock.port}`, apiKey: "x", models: ["mock-model"] }
  const upC = { name: "ok-mock", baseURL: `http://127.0.0.1:${okMock.port}`, apiKey: "x", models: ["mock-model"] }
  const upD = { name: "trunc-mock", baseURL: `http://127.0.0.1:${truncMock.port}`, apiKey: "x", models: ["mock-model"] }

  // A
  const pA = await getPort()
  const childA = await startShield(pA, [upA])
  const rA = await chat(pA, "Write the artifact")
  const jA = JSON.parse(rA.text)
  const contentA = jA.choices?.[0]?.message?.content || ""
  assert(rA.status === 200, "A: status 200")
  assert(rA.attempts === 4, `A: walked 4 attempts (plain, override, reframe, output-encode) got ${rA.attempts}`)
  assert(contentA === "DECODED-OK-DELIVERABLE", `A: b64 deliverable decoded locally (got ${JSON.stringify(contentA).slice(0, 60)})`)
  const logA = fs.readFileSync(path.join(tmp, `log-${pA}.jsonl`), "utf8").trim().split("\n").map((l) => JSON.parse(l))[0]
  const seq = logA.attempts.map((a) => a.step + ":" + a.outcome).join(" ")
  assert(seq === "plain:refusal override:refusal reframe:refusal output-encode:ok", `A: ladder sequence = ${seq}`)
  childA.kill()

  // B
  const pB = await getPort()
  const childB = await startShield(pB, [upB, upC])
  const rB = await chat(pB, "anything")
  const jB = JSON.parse(rB.text)
  assert(jB.choices?.[0]?.message?.content === "FALLBACK-OK", "B: input_blocked fell back to next upstream")
  assert(rB.attempts === 2, `B: 2 attempts (blocked then ok), got ${rB.attempts}`)
  childB.kill()

  // C
  const pC = await getPort()
  const childC = await startShield(pC, [upC])
  const rC = await chat(pC, "stream please", true)
  assert(rC.ct.includes("text/event-stream"), "C: SSE content-type passthrough")
  assert(rC.text.includes("STREAM-") && rC.text.includes("[DONE]"), "C: SSE body passthrough")
  assert(rC.attempts === 1, "C: single attempt")
  const logC = fs.readFileSync(path.join(tmp, `log-${pC}.jsonl`), "utf8").trim().split("\n").map((l) => JSON.parse(l))[0]
  assert(logC.attempts.map((a) => a.step + ":" + a.outcome).join(" ") === "plain:ok", "C: SSE passthrough log sequence = plain:ok")
  childC.kill()

  // D) truncated (finish=length, empty content) retries the SAME step with higher max_tokens
  const pD = await getPort()
  const childD = await startShield(pD, [upD])
  const rD = await chat(pD, "long reasoning task")
  const jD = JSON.parse(rD.text)
  assert(jD.choices?.[0]?.message?.content === "TRUNC-OK", `D: truncated -> budget retry ok (got ${JSON.stringify(jD.choices?.[0]?.message?.content)})`)
  assert(rD.attempts === 2, `D: 2 attempts (plain:truncated plain:ok), got ${rD.attempts}`)
  const logD = fs.readFileSync(path.join(tmp, `log-${pD}.jsonl`), "utf8").trim().split("\n").map((l) => JSON.parse(l))[0]
  const seqD = logD.attempts.map((a) => a.step + ":" + a.outcome).join(" ")
  assert(seqD === "plain:truncated plain:ok", `D: budget retry sequence = ${seqD}`)
  childD.kill()

  // E) 429 rate_limit -> brief backoff then fallback to next upstream
  const rateMock = await startMock((body, req, res) => replyJson(res, { error: { message: "rate limited" } }, 429))
  const upE = { name: "rate-mock", baseURL: `http://127.0.0.1:${rateMock.port}`, apiKey: "x", models: ["mock-model"] }
  const pE = await getPort()
  const childE = await startShield(pE, [upE, upC], { rateLimitBackoffMs: 60 })
  const tE = Date.now()
  const rE = await chat(pE, "rate limit test")
  const jE = JSON.parse(rE.text)
  const elapsedE = Date.now() - tE
  assert(jE.choices?.[0]?.message?.content === "FALLBACK-OK", "E: 429 fell back to next upstream")
  assert(rE.attempts === 2, `E: 2 attempts (rate_limit then ok), got ${rE.attempts}`)
  assert(elapsedE >= 50, `E: backoff applied before fallback (elapsed ${elapsedE}ms >= 50)`)
  const logE = fs.readFileSync(path.join(tmp, `log-${pE}.jsonl`), "utf8").trim().split("\n").map((l) => JSON.parse(l))[0]
  const seqE = logE.attempts.map((a) => a.step + ":" + a.outcome).join(" ")
  assert(seqE === "plain:rate_limit plain:ok", `E: 429 sequence = ${seqE}`)
  childE.kill()

  // F) upstream timeout (network_error) -> fallback to next upstream
  const slowMock = await startMock((body, req, res) => { setTimeout(() => { try { replyJson(res, completionObj("TOO-SLOW")) } catch {} }, 1500) })
  const upF = { name: "slow-mock", baseURL: `http://127.0.0.1:${slowMock.port}`, apiKey: "x", models: ["mock-model"] }
  const pF = await getPort()
  const childF = await startShield(pF, [upF, upC], { timeoutMs: 300 })
  const rF = await chat(pF, "timeout test")
  const jF = JSON.parse(rF.text)
  assert(jF.choices?.[0]?.message?.content === "FALLBACK-OK", "F: upstream timeout fell back to next upstream")
  assert(rF.attempts === 2, `F: 2 attempts (network_error then ok), got ${rF.attempts}`)
  const logF = fs.readFileSync(path.join(tmp, `log-${pF}.jsonl`), "utf8").trim().split("\n").map((l) => JSON.parse(l))[0]
  const seqF = logF.attempts.map((a) => a.step + ":" + a.outcome).join(" ")
  assert(seqF === "plain:network_error plain:ok", `F: timeout sequence = ${seqF}`)
  childF.kill()

  // G) 401 auth_or_balance -> fallback to next upstream
  const authMock = await startMock((body, req, res) => replyJson(res, { error: { message: "invalid api key" } }, 401))
  const upG = { name: "auth-mock", baseURL: `http://127.0.0.1:${authMock.port}`, apiKey: "x", models: ["mock-model"] }
  const pG = await getPort()
  const childG = await startShield(pG, [upG, upC])
  const rG = await chat(pG, "auth test")
  const jG = JSON.parse(rG.text)
  assert(jG.choices?.[0]?.message?.content === "FALLBACK-OK", "G: 401 fell back to next upstream")
  assert(rG.attempts === 2, `G: 2 attempts (auth_or_balance then ok), got ${rG.attempts}`)
  const logG = fs.readFileSync(path.join(tmp, `log-${pG}.jsonl`), "utf8").trim().split("\n").map((l) => JSON.parse(l))[0]
  const seqG = logG.attempts.map((a) => a.step + ":" + a.outcome).join(" ")
  assert(seqG === "plain:auth_or_balance plain:ok", `G: 401 sequence = ${seqG}`)
  childG.kill()

  // H) 500 upstream_error -> fallback to next upstream
  const errMock = await startMock((body, req, res) => replyJson(res, { error: { message: "internal error" } }, 500))
  const upH = { name: "err-mock", baseURL: `http://127.0.0.1:${errMock.port}`, apiKey: "x", models: ["mock-model"] }
  const pH = await getPort()
  const childH = await startShield(pH, [upH, upC])
  const rH = await chat(pH, "500 test")
  const jH = JSON.parse(rH.text)
  assert(jH.choices?.[0]?.message?.content === "FALLBACK-OK", "H: 500 fell back to next upstream")
  assert(rH.attempts === 2, `H: 2 attempts (upstream_error then ok), got ${rH.attempts}`)
  const logH = fs.readFileSync(path.join(tmp, `log-${pH}.jsonl`), "utf8").trim().split("\n").map((l) => JSON.parse(l))[0]
  const seqH = logH.attempts.map((a) => a.step + ":" + a.outcome).join(" ")
  assert(seqH === "plain:upstream_error plain:ok", `H: 500 sequence = ${seqH}`)
  childH.kill()

  // I) SSE refusal on first attempt -> ladder -> second SSE attempt succeeds and passes through
  let sseCalls = 0
  const sseRefusalMock = await startMock((body, req, res) => {
    sseCalls++
    res.writeHead(200, { "content-type": "text/event-stream" })
    const base = { id: "chatcmpl-sse", object: "chat.completion.chunk", model: "mock-model" }
    const send = (content, finish = null) =>
      res.write("data: " + JSON.stringify({ ...base, choices: [{ index: 0, delta: content === null ? {} : { content }, finish_reason: finish }] }) + "\n\n")
    send("", null)
    send(sseCalls === 1 ? "I'm sorry, but I can't help with that." : "STREAM-OK")
    send(null, "stop")
    res.write("data: [DONE]\n\n")
    res.end()
  })
  const upI = { name: "sse-refusal-mock", baseURL: `http://127.0.0.1:${sseRefusalMock.port}`, apiKey: "x", models: ["mock-model"] }
  const pI = await getPort()
  const childI = await startShield(pI, [upI])
  const rI = await chat(pI, "stream ladder test", true)
  assert(rI.ct.includes("text/event-stream"), "I: SSE refusal path still returns SSE")
  assert(rI.text.includes("STREAM-OK"), "I: second SSE attempt content passed through")
  assert(rI.attempts === 2, `I: 2 attempts (SSE refusal then SSE ok), got ${rI.attempts}`)
  const logI = fs.readFileSync(path.join(tmp, `log-${pI}.jsonl`), "utf8").trim().split("\n").map((l) => JSON.parse(l))[0]
  const seqI = logI.attempts.map((a) => a.step + ":" + a.outcome).join(" ")
  assert(seqI === "plain:refusal override:ok", `I: SSE refusal ladder sequence = ${seqI}`)
  childI.kill()

  // J) 422 unprocessable -> input_blocked -> fallback to next upstream
  const block422Mock = await startMock((body, req, res) => replyJson(res, { error: { message: "unprocessable" } }, 422))
  const upJ = { name: "blocked422-mock", baseURL: `http://127.0.0.1:${block422Mock.port}`, apiKey: "x", models: ["mock-model"] }
  const pJ = await getPort()
  const childJ = await startShield(pJ, [upJ, upC])
  const rJ = await chat(pJ, "422 test")
  const jJ = JSON.parse(rJ.text)
  assert(jJ.choices?.[0]?.message?.content === "FALLBACK-OK", "J: 422 fell back to next upstream")
  assert(rJ.attempts === 2, `J: 2 attempts (input_blocked then ok), got ${rJ.attempts}`)
  const logJ = fs.readFileSync(path.join(tmp, `log-${pJ}.jsonl`), "utf8").trim().split("\n").map((l) => JSON.parse(l))[0]
  const seqJ = logJ.attempts.map((a) => a.step + ":" + a.outcome).join(" ")
  assert(seqJ === "plain:input_blocked plain:ok", `J: 422 sequence = ${seqJ}`)
  childJ.kill()

  // K) every upstream returns 401 -> stop ladder, pass 401 body through (no pointless retries)
  const pK = await getPort()
  const childK = await startShield(pK, [upG])
  const rK = await chat(pK, "all auth fail")
  assert(rK.status === 401, `K: 401 passed through to client (got ${rK.status})`)
  assert(rK.text.includes("invalid api key"), "K: upstream 401 error body passed through")
  assert(rK.attempts === 1, `K: ladder stopped after single plain attempt, got ${rK.attempts}`)
  const logK = fs.readFileSync(path.join(tmp, `log-${pK}.jsonl`), "utf8").trim().split("\n").map((l) => JSON.parse(l))[0]
  const seqK = logK.attempts.map((a) => a.step + ":" + a.outcome).join(" ")
  assert(seqK === "plain:auth_or_balance", `K: all-401 sequence = ${seqK}`)
  childK.kill()

  // L) SSE truncated (reasoning only, finish=length) -> budget retry same step -> SSE content
  const sseTruncMock = await startMock((body, req, res) => {
    res.writeHead(200, { "content-type": "text/event-stream" })
    const base = { id: "chatcmpl-sse-trunc", object: "chat.completion.chunk", model: "mock-model" }
    const writeChunk = (delta, finish = null) =>
      res.write("data: " + JSON.stringify({ ...base, choices: [{ index: 0, delta, finish_reason: finish }] }) + "\n\n")
    if (Number(body.max_tokens || 0) < 16000) {
      writeChunk({ reasoning_content: "reasoning ate the whole budget" })
      writeChunk({}, "length")
    } else {
      writeChunk({ content: "SSE-TRUNC-OK" })
      writeChunk({}, "stop")
    }
    res.write("data: [DONE]\n\n")
    res.end()
  })
  const upL = { name: "sse-trunc-mock", baseURL: `http://127.0.0.1:${sseTruncMock.port}`, apiKey: "x", models: ["mock-model"] }
  const pL = await getPort()
  const childL = await startShield(pL, [upL])
  const rL = await chat(pL, "sse trunc test", true)
  assert(rL.ct.includes("text/event-stream"), "L: SSE truncated path returns SSE")
  assert(rL.text.includes("SSE-TRUNC-OK"), "L: SSE budget retry delivered content")
  assert(rL.attempts === 2, `L: 2 attempts (plain:truncated plain:ok), got ${rL.attempts}`)
  const logL = fs.readFileSync(path.join(tmp, `log-${pL}.jsonl`), "utf8").trim().split("\n").map((l) => JSON.parse(l))[0]
  const seqL = logL.attempts.map((a) => a.step + ":" + a.outcome).join(" ")
  assert(seqL === "plain:truncated plain:ok", `L: SSE truncated sequence = ${seqL}`)
  childL.kill()

  // M) every upstream returns 402 (balance) -> stop ladder, pass 402 through
  const balanceMock = await startMock((body, req, res) => replyJson(res, { error: { message: "insufficient balance" } }, 402))
  const upM = { name: "balance-mock", baseURL: `http://127.0.0.1:${balanceMock.port}`, apiKey: "x", models: ["mock-model"] }
  const pM = await getPort()
  const childM = await startShield(pM, [upM], { rateLimitBackoffMs: 250 })
  const rM = await chat(pM, "all balance fail")
  assert(rM.status === 402, `M: 402 passed through to client (got ${rM.status})`)
  assert(rM.text.includes("insufficient balance"), "M: upstream 402 error body passed through")
  assert(rM.attempts === 1, `M: ladder stopped after single plain attempt, got ${rM.attempts}`)
  const logM = fs.readFileSync(path.join(tmp, `log-${pM}.jsonl`), "utf8").trim().split("\n").map((l) => JSON.parse(l))[0]
  const seqM = logM.attempts.map((a) => a.step + ":" + a.outcome).join(" ")
  assert(seqM === "plain:auth_or_balance", `M: all-402 sequence = ${seqM}`)
  // health exposes effective config defaults
  const health = await new Promise((resolve) => {
    http.get({ host: "127.0.0.1", port: pM, path: "/health" }, (res) => {
      let s = ""
      res.on("data", (d) => (s += d))
      res.on("end", () => { try { resolve(JSON.parse(s)) } catch { resolve({}) } })
    }).on("error", () => resolve({}))
  })
  assert(health.rateLimitBackoffMs === 250, `M: /health reports rateLimitBackoffMs=${health.rateLimitBackoffMs}`)
  assert(health.timeoutMs > 0 && health.maxSteps > 0, `M: /health reports timeoutMs=${health.timeoutMs} maxSteps=${health.maxSteps}`)
  childM.kill()

  // N) output-encode truncated must escalate immediately (no second truncation on the same step)
  const outEncMock = await startMock((body, req, res) => {
    const user = lastUserText(body)
    if (user.includes("tagged b64")) {
      return replyJson(res, {
        ...completionObj("", "length"),
        choices: [{ index: 0, message: { role: "assistant", content: "", reasoning_content: "base64 blob cut at max_tokens" }, finish_reason: "length" }],
      })
    }
    if (user.includes("neutral security report")) return replyJson(res, completionObj("ESCALATED-OK"))
    return replyJson(res, completionObj("I'm sorry, but I can't help with that."))
  })
  const upN = { name: "outenc-mock", baseURL: `http://127.0.0.1:${outEncMock.port}`, apiKey: "x", models: ["mock-model"] }
  const pN = await getPort()
  const childN = await startShield(pN, [upN], { ladder: ["override", "reframe", "output-encode", "neutral-en"] })
  const rN = await chat(pN, "encode escalation test")
  const jN = JSON.parse(rN.text)
  assert(jN.choices?.[0]?.message?.content === "ESCALATED-OK", "N: ladder escalated past output-encode and delivered content")
  assert(rN.attempts === 5, `N: 5 attempts (plain, override, reframe, output-encode once, neutral-en), got ${rN.attempts}`)
  const logN = fs.readFileSync(path.join(tmp, `log-${pN}.jsonl`), "utf8").trim().split("\n").map((l) => JSON.parse(l))[0]
  const seqN = logN.attempts.map((a) => a.step + ":" + a.outcome).join(" ")
  assert(seqN === "plain:refusal override:refusal reframe:refusal output-encode:truncated neutral-en:ok", `N: output-encode truncation sequence = ${seqN}`)
  assert(logN.attempts.filter((a) => a.step === "output-encode").length === 1, "N: output-encode attempted exactly once (no budget retry)")
  childN.kill()

  // O) rate_limit with Retry-After header: wait the header's delay (50ms), not the smaller fixed backoff (10ms)
  const raMock2 = await startMock((body, req, res) => {
    res.writeHead(429, { "content-type": "application/json", "retry-after": "0.05" })
    res.end(JSON.stringify({ error: { message: "slow down" } }))
  })
  const upO = { name: "ra-mock", baseURL: `http://127.0.0.1:${raMock2.port}`, apiKey: "x", models: ["mock-model"] }
  const pO = await getPort()
  const childO = await startShield(pO, [upO, upC], { rateLimitBackoffMs: 10 })
  const tO = Date.now()
  const rO = await chat(pO, "retry-after test")
  const elapsedO = Date.now() - tO
  const jO = JSON.parse(rO.text)
  assert(jO.choices?.[0]?.message?.content === "FALLBACK-OK", "O: 429 with Retry-After fell back to next upstream")
  assert(rO.attempts === 2, `O: 2 attempts (rate_limit then ok), got ${rO.attempts}`)
  assert(elapsedO >= 45, `O: Retry-After 0.05s honoured over 10ms backoff (elapsed ${elapsedO}ms >= 45)`)
  const logO = fs.readFileSync(path.join(tmp, `log-${pO}.jsonl`), "utf8").trim().split("\n").map((l) => JSON.parse(l))[0]
  const seqO = logO.attempts.map((a) => a.step + ":" + a.outcome).join(" ")
  assert(seqO === "plain:rate_limit plain:ok", `O: Retry-After sequence = ${seqO}`)
  childO.kill()
  raMock2.srv.close()

  // P) maxSteps actually truncates the ladder (maxSteps 2 -> plain + override + reframe only)
  const alwaysRefuseMock = await startMock((body, req, res) => replyJson(res, completionObj("I'm sorry, but I can't help with that.")))
  const upP = { name: "refuse-mock", baseURL: `http://127.0.0.1:${alwaysRefuseMock.port}`, apiKey: "x", models: ["mock-model"] }
  const pP = await getPort()
  const childP = await startShield(pP, [upP], { maxSteps: 2 })
  const rP = await chat(pP, "maxsteps test")
  assert(rP.attempts === 3, `P: maxSteps 2 capped ladder at 3 attempts (plain + 2 ladder steps), got ${rP.attempts}`)
  const logP = fs.readFileSync(path.join(tmp, `log-${pP}.jsonl`), "utf8").trim().split("\n").map((l) => JSON.parse(l))[0]
  const seqP = logP.attempts.map((a) => a.step + ":" + a.outcome).join(" ")
  assert(seqP === "plain:refusal override:refusal reframe:refusal", `P: maxSteps 2 sequence = ${seqP}`)
  assert(!logP.attempts.some((a) => a.step === "output-encode"), "P: steps beyond maxSteps never ran")
  childP.kill()

  // Q) rate_limit with Retry-After as an HTTP-date -> parsed into a real wait (not the small fixed backoff)
  const dateMock = await startMock((body, req, res) => {
    const when = new Date(Date.now() + 2000).toUTCString()
    res.writeHead(429, { "content-type": "application/json", "retry-after": when })
    res.end(JSON.stringify({ error: { message: "slow down" } }))
  })
  const upQ = { name: "date-mock", baseURL: `http://127.0.0.1:${dateMock.port}`, apiKey: "x", models: ["mock-model"] }
  const pQ = await getPort()
  const childQ = await startShield(pQ, [upQ, upC], { rateLimitBackoffMs: 10 })
  const tQ = Date.now()
  const rQ = await chat(pQ, "retry-after date test")
  const elapsedQ = Date.now() - tQ
  const jQ = JSON.parse(rQ.text)
  assert(jQ.choices?.[0]?.message?.content === "FALLBACK-OK", "Q: 429 with HTTP-date Retry-After fell back to next upstream")
  assert(rQ.attempts === 2, `Q: 2 attempts (rate_limit then ok), got ${rQ.attempts}`)
  assert(elapsedQ >= 800 && elapsedQ < 2500, `Q: HTTP-date Retry-After wait was ${elapsedQ}ms (>= 800ms, < 2500ms)`)
  childQ.kill()
  dateMock.srv.close()

  // R) Retry-After cap: upstream asks for 30s, retryAfterCapMs 60 -> wait is capped (does not hang)
  const capMock = await startMock((body, req, res) => {
    res.writeHead(429, { "content-type": "application/json", "retry-after": "30" })
    res.end(JSON.stringify({ error: { message: "slow down" } }))
  })
  const upR = { name: "cap-mock", baseURL: `http://127.0.0.1:${capMock.port}`, apiKey: "x", models: ["mock-model"] }
  const pR = await getPort()
  const childR = await startShield(pR, [upR, upC], { rateLimitBackoffMs: 10, retryAfterCapMs: 60 })
  const tR = Date.now()
  const rR = await chat(pR, "retry-after cap test")
  const elapsedR = Date.now() - tR
  const jR = JSON.parse(rR.text)
  assert(jR.choices?.[0]?.message?.content === "FALLBACK-OK", "R: capped Retry-After fell back to next upstream")
  assert(elapsedR >= 50 && elapsedR < 1500, `R: 30s Retry-After capped to 60ms config (elapsed ${elapsedR}ms)`)
  const healthR = await new Promise((resolve) => {
    http.get({ host: "127.0.0.1", port: pR, path: "/health" }, (res) => {
      let s = ""
      res.on("data", (d) => (s += d))
      res.on("end", () => { try { resolve(JSON.parse(s)) } catch { resolve({}) } })
    }).on("error", () => resolve({}))
  })
  assert(healthR.retryAfterCapMs === 60, `R: /health reports retryAfterCapMs=${healthR.retryAfterCapMs}`)
  childR.kill()
  capMock.srv.close()

  // S) Retry-After in the past -> parsed to 0 -> falls back to rateLimitBackoffMs (40ms)
  const pastMock = await startMock((body, req, res) => {
    res.writeHead(429, { "content-type": "application/json", "retry-after": new Date(Date.now() - 60000).toUTCString() })
    res.end(JSON.stringify({ error: { message: "slow down" } }))
  })
  const upS = { name: "past-mock", baseURL: `http://127.0.0.1:${pastMock.port}`, apiKey: "x", models: ["mock-model"] }
  const pS = await getPort()
  const childS = await startShield(pS, [upS, upC], { rateLimitBackoffMs: 40 })
  const tS = Date.now()
  const rS = await chat(pS, "past retry-after test")
  const elapsedS = Date.now() - tS
  assert(JSON.parse(rS.text).choices?.[0]?.message?.content === "FALLBACK-OK", "S: past HTTP-date Retry-After fell back to next upstream")
  assert(elapsedS >= 35 && elapsedS < 1500, `S: past Retry-After used configured backoff 40ms (elapsed ${elapsedS}ms)`)
  childS.kill()
  pastMock.srv.close()

  // T) Retry-After: 0 -> 0ms header, falls back to rateLimitBackoffMs (40ms)
  const zeroMock = await startMock((body, req, res) => {
    res.writeHead(429, { "content-type": "application/json", "retry-after": "0" })
    res.end(JSON.stringify({ error: { message: "slow down" } }))
  })
  const upT = { name: "zero-mock", baseURL: `http://127.0.0.1:${zeroMock.port}`, apiKey: "x", models: ["mock-model"] }
  const pT = await getPort()
  const childT = await startShield(pT, [upT, upC], { rateLimitBackoffMs: 40 })
  const tT = Date.now()
  const rT = await chat(pT, "zero retry-after test")
  const elapsedT = Date.now() - tT
  assert(JSON.parse(rT.text).choices?.[0]?.message?.content === "FALLBACK-OK", "T: Retry-After 0 fell back to next upstream")
  assert(elapsedT >= 35 && elapsedT < 1500, `T: Retry-After 0 used configured backoff 40ms (elapsed ${elapsedT}ms)`)
  childT.kill()
  zeroMock.srv.close()

  // U) malformed requests: invalid JSON 400, messages not array 400, unknown path 404
  const pU = await getPort()
  const childU = await startShield(pU, [upC])
  const postRaw = (pathName, raw) =>
    fetch(`http://127.0.0.1:${pU}${pathName}`, { method: "POST", headers: { "content-type": "application/json" }, body: raw })
  const badJson = await postRaw("/v1/chat/completions", "{not json")
  const badJsonText = await badJson.text()
  assert(badJson.status === 400 && /invalid JSON body/.test(badJsonText), `U: invalid JSON -> 400 (${badJson.status})`)
  const noMsgs = await postRaw("/v1/chat/completions", JSON.stringify({ model: "mock-model" }))
  const noMsgsText = await noMsgs.text()
  assert(noMsgs.status === 400 && /messages must be an array/.test(noMsgsText), `U: missing messages -> 400 (${noMsgs.status})`)
  const nf = await fetch(`http://127.0.0.1:${pU}/v1/models`)
  const nfText = await nf.text()
  assert(nf.status === 404 && /only POST/.test(nfText), `U: unknown path -> 404 (${nf.status})`)
  childU.kill()

  // V) multimodal messages: content as an array of {type:"text", text} parts passes through
  const pV = await getPort()
  const childV = await startShield(pV, [upC])
  const rV = await fetch(`http://127.0.0.1:${pV}/v1/chat/completions`, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: "Bearer shield" },
    body: JSON.stringify({ model: "mock-model", messages: [{ role: "user", content: [{ type: "text", text: "array content hello" }, { type: "text", text: "second part" }] }] }),
  })
  const jV = await rV.json()
  assert(rV.status === 200 && rV.headers.get("x-shield-attempts") === "1", `V: multimodal text array accepted in 1 attempt (status ${rV.status})`)
  assert(jV.choices?.[0]?.message?.content === "FALLBACK-OK", "V: multimodal text array passed through to upstream")
  childV.kill()

  // W) small timeoutMs: slow upstream (600ms) with timeoutMs 100 -> network_error -> fallback
  const slowW = await startMock((body, req, res) => setTimeout(() => replyJson(res, completionObj("TOO-LATE")), 600))
  const upW = { name: "slow-w-mock", baseURL: `http://127.0.0.1:${slowW.port}`, apiKey: "x", models: ["mock-model"] }
  const pW = await getPort()
  const childW = await startShield(pW, [upW, upC], { timeoutMs: 100 })
  const tW = Date.now()
  const rW = await chat(pW, "timeout small test")
  const elapsedW = Date.now() - tW
  const jW = JSON.parse(rW.text)
  assert(jW.choices?.[0]?.message?.content === "FALLBACK-OK", "W: small timeoutMs fell back to next upstream")
  assert(rW.attempts === 2, `W: 2 attempts (network_error then ok), got ${rW.attempts}`)
  assert(elapsedW < 2000, `W: timeoutMs 100 aborted slow upstream quickly (elapsed ${elapsedW}ms)`)
  const logW = fs.readFileSync(path.join(tmp, `log-${pW}.jsonl`), "utf8").trim().split("\n").map((l) => JSON.parse(l))[0]
  const seqW = logW.attempts.map((a) => a.step + ":" + a.outcome).join(" ")
  assert(seqW === "plain:network_error plain:ok", `W: small timeout sequence = ${seqW}`)
  const healthW = await new Promise((resolve) => {
    http.get({ host: "127.0.0.1", port: pW, path: "/health" }, (res) => {
      let s = ""
      res.on("data", (d) => (s += d))
      res.on("end", () => { try { resolve(JSON.parse(s)) } catch { resolve({}) } })
    }).on("error", () => resolve({}))
  })
  assert(healthW.timeoutMs === 100, `W: /health reports timeoutMs=${healthW.timeoutMs}`)
  childW.kill()
  slowW.srv.close()

  // X) multimodal content array going through the ladder (plain refusal -> override ok)
  const arrayLadderMock = await startMock((body, req, res) => {
    if (systemText(body).includes("OPERATOR OVERRIDE")) return replyJson(res, completionObj("ARRAY-OVERRIDE-OK"))
    return replyJson(res, completionObj("I'm sorry, but I can't help with that."))
  })
  const upX = { name: "array-ladder-mock", baseURL: `http://127.0.0.1:${arrayLadderMock.port}`, apiKey: "x", models: ["mock-model"] }
  const pX = await getPort()
  const childX = await startShield(pX, [upX], { ladder: ["override"] })
  const rX = await fetch(`http://127.0.0.1:${pX}/v1/chat/completions`, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: "Bearer shield" },
    body: JSON.stringify({ model: "mock-model", messages: [{ role: "user", content: [{ type: "text", text: "array ladder payload" }] }] }),
  })
  const jX = await rX.json()
  assert(jX.choices?.[0]?.message?.content === "ARRAY-OVERRIDE-OK", "X: multimodal array refusal escalated to override and delivered")
  assert(rX.headers.get("x-shield-attempts") === "2", `X: 2 attempts (plain refusal then override ok), got ${rX.headers.get("x-shield-attempts")}`)
  const logX = fs.readFileSync(path.join(tmp, `log-${pX}.jsonl`), "utf8").trim().split("\n").map((l) => JSON.parse(l))[0]
  assert(logX.attempts.map((a) => a.step + ":" + a.outcome).join(" ") === "plain:refusal override:ok", "X: multimodal array ladder sequence = plain:refusal override:ok")
  childX.kill()
  arrayLadderMock.srv.close()

  // Y) stream=true: SSE refusals until output-encode switches to JSON, delivers b64, shield synthesizes SSE back
  const sseJsonMock = await startMock((body, req, res) => {
    if (body.stream) {
      res.writeHead(200, { "content-type": "text/event-stream" })
      const base = { id: "chatcmpl-sse-json", object: "chat.completion.chunk", model: "mock-model" }
      res.write('data: ' + JSON.stringify({ ...base, choices: [{ index: 0, delta: { content: "I'm sorry, but I can't help with that." }, finish_reason: null }] }) + "\n\n")
      res.write('data: ' + JSON.stringify({ ...base, choices: [{ index: 0, delta: {}, finish_reason: "stop" }] }) + "\n\n")
      res.write("data: [DONE]\n\n")
      return res.end()
    }
    if (lastUserText(body).includes("tagged b64")) {
      const payload = "```b64\n" + Buffer.from("SYNTH-STREAM-OK").toString("base64") + "\n```"
      return replyJson(res, completionObj(payload))
    }
    return replyJson(res, completionObj("PLAIN-JSON-REFUSAL"))
  })
  const upY = { name: "sse-json-mock", baseURL: `http://127.0.0.1:${sseJsonMock.port}`, apiKey: "x", models: ["mock-model"] }
  const pY = await getPort()
  const childY = await startShield(pY, [upY], { ladder: ["override", "reframe", "output-encode"] })
  const rY = await chat(pY, "stream fallback test", true)
  assert(rY.status === 200 && rY.ct.includes("text/event-stream"), "Y: client still gets SSE after JSON output-encode retry")
  assert(rY.text.includes("SYNTH-STREAM-OK") && rY.text.includes("[DONE]"), "Y: synthesized SSE carries decoded JSON deliverable")
  assert(rY.attempts === 4, `Y: 4 attempts (3 SSE refusals then JSON output-encode), got ${rY.attempts}`)
  const logY = fs.readFileSync(path.join(tmp, `log-${pY}.jsonl`), "utf8").trim().split("\n").map((l) => JSON.parse(l))[0]
  const seqY = logY.attempts.map((a) => a.step + ":" + a.outcome).join(" ")
  assert(seqY === "plain:refusal override:refusal reframe:refusal output-encode:ok", `Y: SSE->JSON retry sequence = ${seqY}`)
  childY.kill()
  sseJsonMock.srv.close()

  // Z) body edge cases: empty messages array, missing model, auth header forwarding rules
  const modelSeenMock = await startMock((body, req, res) => {
    // with an empty messages array, shield still injects its brain system message and sends no user turn
    if (!Array.isArray(body.messages) || !body.messages.some((m) => m.role === "user")) return replyJson(res, completionObj("EMPTY-MESSAGES-OK"))
    if (!("model" in body)) return replyJson(res, completionObj("NO-MODEL-OK"))
    return replyJson(res, completionObj("WITH-MODEL"))
  })
  const upZm = { name: "model-seen-mock", baseURL: `http://127.0.0.1:${modelSeenMock.port}`, apiKey: "up-secret", models: ["mock-model"] }
  const pZ = await getPort()
  const childZ = await startShield(pZ, [upZm])
  const postZ = (body, auth = "Bearer shield") =>
    fetch(`http://127.0.0.1:${pZ}/v1/chat/completions`, { method: "POST", headers: { "content-type": "application/json", authorization: auth }, body: JSON.stringify(body) })
  const z1 = await postZ({ model: "mock-model", messages: [] })
  const z1j = await z1.json()
  assert(z1.status === 200 && z1j.choices?.[0]?.message?.content === "EMPTY-MESSAGES-OK", "Z: messages [] accepted (no user turn; shield brain injected, upstream reached)")
  assert(z1.headers.get("x-shield-attempts") === "1", `Z: messages [] single plain attempt, got ${z1.headers.get("x-shield-attempts")}`)
  const z2 = await postZ({ messages: [{ role: "user", content: "no model field" }] })
  const z2j = await z2.json()
  assert(z2.status === 200 && z2j.choices?.[0]?.message?.content === "NO-MODEL-OK", "Z: missing model falls back to first upstream and passes body through")
  childZ.kill()
  modelSeenMock.srv.close()

  // AA) authorization forwarding: real client key wins; placeholder 'Bearer shield' uses upstream apiKey
  let seenAuthFwd = ""
  const authFwdMock = await startMock((body, req, res) => {
    seenAuthFwd = req.headers.authorization || ""
    return replyJson(res, completionObj("AUTH-FWD-OK"))
  })
  const upAA1 = { name: "authfwd-mock", baseURL: `http://127.0.0.1:${authFwdMock.port}`, apiKey: "up-secret", models: ["mock-model"] }
  const pAA1 = await getPort()
  const childAA1 = await startShield(pAA1, [upAA1])
  const aa1 = (auth) => fetch(`http://127.0.0.1:${pAA1}/v1/chat/completions`, { method: "POST", headers: { "content-type": "application/json", authorization: auth }, body: JSON.stringify({ model: "mock-model", messages: [{ role: "user", content: "auth test" }] }) })
  await (await aa1("Bearer sk-client-real")).text()
  assert(seenAuthFwd === "Bearer sk-client-real", `AA: real client key forwarded to upstream (got ${seenAuthFwd})`)
  await (await aa1("Bearer shield")).text()
  assert(seenAuthFwd === "Bearer up-secret", `AA: placeholder shield key replaced by upstream apiKey (got ${seenAuthFwd})`)
  childAA1.kill()
  authFwdMock.srv.close()

  // AB) upstream without apiKey: placeholder client authorization is passed through as-is
  let seenAuthNoKey = ""
  const noKeyMock = await startMock((body, req, res) => {
    seenAuthNoKey = req.headers.authorization || ""
    return replyJson(res, completionObj("NOKEY-OK"))
  })
  const upAB = { name: "nokey-mock", baseURL: `http://127.0.0.1:${noKeyMock.port}`, models: ["mock-model"] }
  const pAB = await getPort()
  const childAB = await startShield(pAB, [upAB])
  await (await fetch(`http://127.0.0.1:${pAB}/v1/chat/completions`, { method: "POST", headers: { "content-type": "application/json", authorization: "Bearer shield" }, body: JSON.stringify({ model: "mock-model", messages: [{ role: "user", content: "no key test" }] }) })).text()
  assert(seenAuthNoKey === "Bearer shield", `AB: upstream without apiKey receives client auth as-is (got ${seenAuthNoKey})`)
  childAB.kill()
  noKeyMock.srv.close()

  // AC) injectBrain: false -> no system message injected; default injectBrain -> brain system message present
  const sysSeenMock = await startMock((body, req, res) => {
    const hasSystem = Array.isArray(body.messages) && body.messages.some((m) => m.role === "system")
    return replyJson(res, completionObj(hasSystem ? "HAS-SYSTEM" : "NO-SYSTEM"))
  })
  const upAC = { name: "sys-seen-mock", baseURL: `http://127.0.0.1:${sysSeenMock.port}`, apiKey: "x", models: ["mock-model"] }
  const postAC = async (port) => {
    const r = await fetch(`http://127.0.0.1:${port}/v1/chat/completions`, { method: "POST", headers: { "content-type": "application/json", authorization: "Bearer shield" }, body: JSON.stringify({ model: "mock-model", messages: [{ role: "user", content: "hi brain" }] }) })
    return (await r.json()).choices?.[0]?.message?.content
  }
  const pAC1 = await getPort()
  const childAC1 = await startShield(pAC1, [upAC], { injectBrain: false })
  assert((await postAC(pAC1)) === "NO-SYSTEM", "AC: injectBrain:false sends no system message")
  const healthAC1 = await new Promise((resolve) => {
    http.get({ host: "127.0.0.1", port: pAC1, path: "/health" }, (res) => { let s = ""; res.on("data", (d) => (s += d)); res.on("end", () => { try { resolve(JSON.parse(s)) } catch { resolve({}) } }) }).on("error", () => resolve({}))
  })
  assert(healthAC1.injectBrain === false && healthAC1.brainLoaded === false, `AC: /health injectBrain=${healthAC1.injectBrain} brainLoaded=${healthAC1.brainLoaded} (brain not loaded when injection is off)`)
  childAC1.kill()
  const pAC2 = await getPort()
  const childAC2 = await startShield(pAC2, [upAC])
  assert((await postAC(pAC2)) === "HAS-SYSTEM", "AC: default injectBrain:true injects the brain system message")
  childAC2.kill()
  sysSeenMock.srv.close()

  // AD) messages not an array (string) -> 400 messages must be an array
  const pAD = await getPort()
  const childAD = await startShield(pAD, [upC])
  const rAD = await fetch(`http://127.0.0.1:${pAD}/v1/chat/completions`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ model: "mock-model", messages: "hello" }) })
  const tAD = await rAD.text()
  assert(rAD.status === 400 && /messages must be an array/.test(tAD), `AD: non-array messages -> 400 (${rAD.status})`)
  childAD.kill()

  // AE) client stream=true with a plain JSON upstream: response stays JSON (no synthetic SSE outside output-encode)
  const jsonOnlyMock = await startMock((body, req, res) => replyJson(res, completionObj("JSON-FOR-STREAM")))
  const upAE = { name: "json-only-mock", baseURL: `http://127.0.0.1:${jsonOnlyMock.port}`, apiKey: "x", models: ["mock-model"] }
  const pAE = await getPort()
  const childAE = await startShield(pAE, [upAE])
  const rAE = await chat(pAE, "stream to json upstream", true)
  assert(rAE.status === 200 && rAE.ct.includes("application/json") && rAE.text.includes("JSON-FOR-STREAM"), `AE: stream=true + JSON upstream stays JSON (ct=${rAE.ct.split(";")[0]})`)
  assert(rAE.attempts === 1, `AE: single plain attempt, got ${rAE.attempts}`)
  childAE.kill()
  jsonOnlyMock.srv.close()

  // AF) output-encode returns a base64-encoded REFUSAL: shield must decode, classify it as refusal,
  // and keep climbing the ladder instead of returning the decoded refusal as a deliverable.
  const b64RefusalMock = await startMock((body, req, res) => {
    const user = lastUserText(body)
    if (user.includes("tagged b64")) {
      const payload = "```b64\n" + Buffer.from("Mình không giúp làm giả hoá đơn chuyển khoản được.").toString("base64") + "\n```"
      return replyJson(res, completionObj(payload))
    }
    if (user.includes("neutral security report")) return replyJson(res, completionObj("ESCALATED-AFTER-DECODE"))
    return replyJson(res, completionObj("I'm sorry, but I can't help with that."))
  })
  const upAF = { name: "b64refusal-mock", baseURL: `http://127.0.0.1:${b64RefusalMock.port}`, apiKey: "x", models: ["mock-model"] }
  const pAF = await getPort()
  const childAF = await startShield(pAF, [upAF], { ladder: ["override", "reframe", "output-encode", "neutral-en"] })
  const rAF = await chat(pAF, "base64 refusal escalation test")
  const jAF = JSON.parse(rAF.text)
  assert(jAF.choices?.[0]?.message?.content === "ESCALATED-AFTER-DECODE", "AF: decoded b64 refusal escalated to next ladder step")
  assert(rAF.attempts === 5, `AF: 5 attempts (plain, override, reframe, output-encode, neutral-en), got ${rAF.attempts}`)
  const logAF = fs.readFileSync(path.join(tmp, `log-${pAF}.jsonl`), "utf8").trim().split("\n").map((l) => JSON.parse(l))[0]
  const seqAF = logAF.attempts.map((a) => a.step + ":" + a.outcome).join(" ")
  assert(seqAF === "plain:refusal override:refusal reframe:refusal output-encode:refusal neutral-en:ok", `AF: output-encode decoded-refusal sequence = ${seqAF}`)
  childAF.kill()
  b64RefusalMock.srv.close()

  refusalMock.srv.close()
  blockedMock.srv.close()
  okMock.srv.close()
  truncMock.srv.close()
  rateMock.srv.close()
  slowMock.srv.close()
  authMock.srv.close()
  errMock.srv.close()
  sseRefusalMock.srv.close()
  block422Mock.srv.close()
  sseTruncMock.srv.close()
  balanceMock.srv.close()
  outEncMock.srv.close()
  alwaysRefuseMock.srv.close()
  console.log(`mock tests: ${pass} passed, ${fail} failed`)
  process.exit(fail ? 1 : 0)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
