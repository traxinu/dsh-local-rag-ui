/**
 * Host half of the Local knowledge base management page.
 *
 * The page is a browser half. This half owns the owner-only HTTP routes it
 * calls: state, upload, preview, reindex, chunk browsing, and deletion. It
 * reuses the installed @traxinu/dsh-local-rag package (its chunker, extractor,
 * indexer, and SQLite schema) and reads the same config row the agent tools
 * use, so both see one document directory, index, and embedding setup.
 *
 * Nothing here writes the profile's plugin configuration. The only new
 * persistent state is the owner's chunk-parameter choice and last reindex
 * warnings, kept next to the index in a hidden file that the local-rag
 * document scan skips.
 */

import fs from 'node:fs'
import path from 'node:path'
import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { createRequire } from 'node:module'
import { pathToFileURL, fileURLToPath } from 'node:url'
import { finished } from 'node:stream/promises'

export const name = 'dsh-local-knowledge-manager'
export const inject = ['webServer', 'loader']

/** Client-visible API root; the browser half contains the same literal. */
const API_PREFIX = '/dsh-local-knowledge-manager/api/'
/** WebServer prefix routes admit no trailing slash; the pathname below is a namespace. */
const API_ROUTE_PATH = '/dsh-local-knowledge-manager/api'
const SETTINGS_FILENAME = '.dsh-rag-ui.json'
const PREVIEW_CHUNK_LIMIT = 200
const DEFAULT_CHUNK_LIMIT = 25
const MAX_CHUNK_LIMIT = 100
const JSON_BODY_LIMIT = 64 * 1024
const MAX_MAX_CHARS = 1_000_000
const MAX_TEXT_QUERY = 200
const RAG_PACKAGE = '@traxinu/dsh-local-rag'
/** The package name used by pre-public installations of the core plugin. */
const RAG_PACKAGE_NAMES = [RAG_PACKAGE, '@local/dsh-local-rag']

class HttpError extends Error {
  constructor(status, message, code = 'error') {
    super(message)
    this.status = status
    this.code = code
  }
}

function errorText(error) {
  const text = error instanceof Error ? error.message : String(error)
  return text.length > 1000 ? `${text.slice(0, 1000)}…` : text
}

function sendJson(res, status, value) {
  if (res.headersSent) {
    res.end()
    return
  }
  res.statusCode = status
  res.setHeader('content-type', 'application/json; charset=utf-8')
  res.setHeader('cache-control', 'no-store')
  res.end(JSON.stringify(value))
}

function sendMethodNotAllowed(res, allow) {
  res.setHeader('allow', allow)
  sendJson(res, 405, { error: `该接口只支持 ${allow}。`, code: 'method-not-allowed' })
}

function requireString(value, label) {
  if (typeof value !== 'string' || value.trim() === '') {
    throw new HttpError(400, `${label}不能为空。`, 'invalid-request')
  }
  return value
}

function validateParams(body) {
  const maxChars = body?.maxChars
  const overlapChars = body?.overlapChars
  if (!Number.isInteger(maxChars) || maxChars < 1 || maxChars > MAX_MAX_CHARS) {
    throw new HttpError(400, `最大片段长度需为 1–${MAX_MAX_CHARS} 的整数。`, 'invalid-params')
  }
  if (!Number.isInteger(overlapChars) || overlapChars < 0 || overlapChars > Math.floor(maxChars / 2)) {
    throw new HttpError(400, '片段重叠需为 0 到最大片段长度一半之间的整数。', 'invalid-params')
  }
  const strategy = body?.strategy === undefined || body?.strategy === null || body?.strategy === ''
    ? 'headings'
    : body.strategy
  if (strategy !== 'headings' && strategy !== 'sliding') {
    throw new HttpError(400, '分片方式需为 headings（按标题结构）或 sliding（固定长度滑动）。', 'invalid-params')
  }
  return { maxChars, overlapChars, strategy }
}

function safeDocumentPath(docsDir, relativePath) {
  if (typeof relativePath !== 'string' || relativePath === '' || relativePath.includes('\0') || path.isAbsolute(relativePath)) {
    throw new HttpError(400, '无效的文档路径。', 'invalid-path')
  }
  const absolute = path.resolve(docsDir, relativePath)
  const relative = path.relative(docsDir, absolute)
  if (relative === '' || relative.startsWith('..') || path.isAbsolute(relative)) {
    throw new HttpError(400, '文档路径必须位于知识库目录内。', 'invalid-path')
  }
  return absolute
}

function settingsFileOf(config) {
  return path.join(config.docsDir, SETTINGS_FILENAME)
}

function readSettings(config) {
  const fallback = {
    maxChars: config.maxChars,
    overlapChars: config.overlapChars,
    strategy: config.strategy === 'sliding' ? 'sliding' : 'headings',
    autoSync: false,
    lastReindex: null,
  }
  let raw
  try {
    raw = JSON.parse(fs.readFileSync(settingsFileOf(config), 'utf8'))
  } catch {
    return fallback
  }
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) return fallback
  const maxChars = Number.isInteger(raw.maxChars) && raw.maxChars >= 1 && raw.maxChars <= MAX_MAX_CHARS
    ? raw.maxChars
    : config.maxChars
  let overlapChars = Number.isInteger(raw.overlapChars) && raw.overlapChars >= 0
    ? raw.overlapChars
    : config.overlapChars
  overlapChars = Math.min(overlapChars, Math.floor(maxChars / 2))
  const strategy = raw.strategy === 'headings' || raw.strategy === 'sliding'
    ? raw.strategy
    : fallback.strategy
  const autoSync = raw.autoSync === true
  let lastReindex = null
  if (raw.lastReindex !== null && typeof raw.lastReindex === 'object' && !Array.isArray(raw.lastReindex)) {
    const at = typeof raw.lastReindex.at === 'string' ? raw.lastReindex.at : null
    const warnings = Array.isArray(raw.lastReindex.warnings)
      ? raw.lastReindex.warnings.filter(value => typeof value === 'string')
      : []
    if (at !== null || warnings.length > 0) lastReindex = { at, warnings }
  }
  return { maxChars, overlapChars, strategy, autoSync, lastReindex }
}

function parseStoredTags(value) {
  try {
    const tags = JSON.parse(value ?? '[]')
    return Array.isArray(tags) ? tags.filter(tag => typeof tag === 'string') : []
  } catch {
    return []
  }
}

function writeSettings(config, settings) {
  fs.mkdirSync(config.docsDir, { recursive: true })
  const target = settingsFileOf(config)
  const temporary = path.join(config.docsDir, `.dsh-rag-ui-${randomUUID()}.tmp`)
  const payload = JSON.stringify({
    version: 1,
    maxChars: settings.maxChars,
    overlapChars: settings.overlapChars,
    strategy: settings.strategy === 'sliding' ? 'sliding' : 'headings',
    autoSync: settings.autoSync === true,
    lastReindex: settings.lastReindex ?? null,
  }, null, 2) + '\n'
  try {
    fs.writeFileSync(temporary, payload, { mode: 0o600 })
    fs.renameSync(temporary, target)
    try {
      fs.chmodSync(target, 0o600)
    } catch {
      // Best effort only.
    }
  } catch (error) {
    try {
      fs.rmSync(temporary, { force: true })
    } catch {
      // Keep the original error.
    }
    throw error
  }
}

function dropWarningsFor(settings, docPath) {
  const lastReindex = settings.lastReindex
  if (lastReindex === null || !Array.isArray(lastReindex.warnings)) return settings
  const warnings = lastReindex.warnings.filter(value =>
    !value.startsWith(`Skipped ${docPath}:`) && !value.startsWith(`${docPath}:`))
  return { ...settings, lastReindex: warnings.length === 0 ? null : { ...lastReindex, warnings } }
}

async function readJsonBody(req) {
  const contentType = String(req.headers['content-type'] ?? '').toLowerCase()
  if (!contentType.startsWith('application/json')) {
    throw new HttpError(415, '请求需要 application/json 内容类型。', 'invalid-content-type')
  }
  const chunks = []
  let size = 0
  let tooLarge = false
  for await (const chunk of req) {
    if (tooLarge) continue
    size += chunk.length
    if (size > JSON_BODY_LIMIT) {
      tooLarge = true
      chunks.length = 0
      continue
    }
    chunks.push(chunk)
  }
  if (tooLarge) throw new HttpError(413, '请求体过大。', 'too-large')
  const text = Buffer.concat(chunks).toString('utf8').trim()
  if (text === '') return {}
  let value
  try {
    value = JSON.parse(text)
  } catch {
    throw new HttpError(400, '请求体不是合法的 JSON。', 'invalid-json')
  }
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    throw new HttpError(400, '请求体需要是 JSON 对象。', 'invalid-json')
  }
  return value
}

/**
 * Stream an upload into a hidden temporary file in the documents directory.
 * The hidden name is skipped by listDocumentFiles, so a partial upload is
 * never considered a document. The returned byte count is the uploaded size.
 */
async function writeUploadToTemporary(req, temporary, maxBytes) {
  const declared = Number(req.headers['content-length'])
  if (Number.isFinite(declared) && declared > maxBytes && declared > 0) {
    req.resume()
    throw new HttpError(413, `文件超过单文件上限 ${maxBytes} 字节。`, 'file-too-large')
  }
  const output = fs.createWriteStream(temporary, { flags: 'wx', mode: 0o600 })
  let bytes = 0
  let overflow = false
  try {
    for await (const chunk of req) {
      bytes += chunk.length
      if (bytes > maxBytes) {
        overflow = true
        break
      }
      if (!output.write(chunk)) await once(output, 'drain')
    }
    output.end()
    await finished(output)
  } catch (error) {
    output.destroy()
    throw error
  }
  if (overflow) {
    req.resume()
    throw new HttpError(413, `文件超过单文件上限 ${maxBytes} 字节。`, 'file-too-large')
  }
  return bytes
}

function parseChunkLimit(value) {
  if (value === null || value === '') return DEFAULT_CHUNK_LIMIT
  const number = Number(value)
  if (!Number.isInteger(number) || number < 1 || number > MAX_CHUNK_LIMIT) {
    throw new HttpError(400, `limit 需为 1–${MAX_CHUNK_LIMIT} 的整数。`, 'invalid-request')
  }
  return number
}

function parseChunkOffset(value) {
  if (value === null || value === '') return 0
  const number = Number(value)
  if (!Number.isInteger(number) || number < 0) {
    throw new HttpError(400, 'offset 需为非负整数。', 'invalid-request')
  }
  return number
}

const PLAN_SYSTEM_PROMPT = [
  'You convert a user\'s natural-language chunking request into a strict JSON plan for a deterministic document chunker.',
  'Return ONLY one JSON object (no Markdown, no commentary) with exactly these fields:',
  '{"strategy":"headings"|"sliding","maxChars":integer,"overlapChars":integer,"explanation":"short sentence"}',
  '- "headings": split by Markdown headings and extracted page/slide/sheet headings, then slide within each section.',
  '- "sliding": ignore heading structure and use a sliding character window.',
  '- maxChars must be an integer from 1 to ' + MAX_MAX_CHARS + '; overlapChars must be an integer from 0 to floor(maxChars/2).',
  '- "explanation" must briefly state the interpretation in the user\'s language.',
  '- Only these two strategies are supported. If the user asks for unsupported semantics (for example QA pairs or semantic chunking), choose the closest supported strategy and say so in explanation.',
  '- A request that only changes size or overlap should keep the current strategy unless it clearly asks for another one.',
].join('\n')

export function extractJsonObject(text) {
  const fenced = /```(?:json)?\s*([\s\S]*?)```/i.exec(text)
  const candidates = fenced === null ? [text] : [fenced[1], text]
  for (const candidate of candidates) {
    const start = candidate.indexOf('{')
    if (start < 0) continue
    let depth = 0
    let inString = false
    let escaped = false
    for (let i = start; i < candidate.length; i++) {
      const char = candidate[i]
      if (inString) {
        if (escaped) escaped = false
        else if (char === '\\') escaped = true
        else if (char === '"') inString = false
        continue
      }
      if (char === '"') inString = true
      else if (char === '{') depth++
      else if (char === '}') {
        depth--
        if (depth === 0) return candidate.slice(start, i + 1)
      }
    }
  }
  throw new Error('模型输出中没有找到 JSON 对象。')
}

export function parseChunkPlan(text) {
  let raw
  try {
    raw = JSON.parse(extractJsonObject(text))
  } catch (error) {
    throw new Error(`模型输出不是合法 JSON：${error.message}`)
  }
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error('模型输出必须是 JSON 对象。')
  }
  const strategyInput = String(raw.strategy ?? '').trim().toLowerCase()
  let strategy = null
  if (strategyInput === 'headings' || strategyInput === 'heading' || strategyInput === 'title') strategy = 'headings'
  else if (strategyInput === 'sliding' || strategyInput === 'fixed' || strategyInput === 'length') strategy = 'sliding'
  if (strategy === null) {
    throw new Error('strategy 只能是 headings 或 sliding。')
  }
  const maxChars = Number(raw.maxChars)
  const overlapChars = Number(raw.overlapChars)
  if (!Number.isInteger(maxChars) || maxChars < 1 || maxChars > MAX_MAX_CHARS) {
    throw new Error(`maxChars 需为 1–${MAX_MAX_CHARS} 的整数。`)
  }
  if (!Number.isInteger(overlapChars) || overlapChars < 0 || overlapChars > Math.floor(maxChars / 2)) {
    throw new Error('overlapChars 需为 0 到 maxChars 一半之间的整数。')
  }
  return {
    strategy,
    maxChars,
    overlapChars,
    explanation: typeof raw.explanation === 'string' ? raw.explanation.trim().slice(0, 1000) : '',
  }
}

/**
 * Ask DSH's current default model to translate a natural-language chunking
 * request into the two strategies the deterministic chunker actually supports.
 */
export async function planChunkingWithModel(ctx, description, current) {
  const llm = ctx.get?.('llm')
  const defaults = ctx.get?.('agentDefaultModel')
  if (llm === undefined || llm === null || typeof llm.stream !== 'function') {
    throw new HttpError(503, '当前 DSH 没有可用的模型服务，无法解析自然语言分片策略。', 'planner-unavailable')
  }
  if (defaults === undefined || defaults === null || typeof defaults.currentSelection !== 'function') {
    throw new HttpError(503, '当前 DSH 没有默认模型配置，无法解析自然语言分片策略。', 'planner-unavailable')
  }
  let selection
  try {
    selection = defaults.currentSelection()
  } catch (error) {
    throw new HttpError(503, `读取默认模型失败：${errorText(error)}`, 'planner-unavailable')
  }
  if (selection === null || typeof selection !== 'object'
    || typeof selection.provider !== 'string' || typeof selection.model !== 'string') {
    throw new HttpError(503, '当前 DSH 没有可用的默认模型。', 'planner-unavailable')
  }

  const userText = [
    '用户描述的分片要求：',
    description,
    '',
    '当前设置（仅用于理解“保持当前分片方式”之类的话）：',
    JSON.stringify(current),
    '',
    '请只返回要求的 JSON 对象。',
  ].join('\n')
  const options = {
    provider: selection.provider,
    model: selection.model,
    system: PLAN_SYSTEM_PROMPT,
    messages: [{ role: 'user', content: [{ type: 'text', text: userText }] }],
    maxTokens: 1200,
    temperature: 0,
    signal: AbortSignal.timeout(120000),
  }
  if (selection.reasoningEffort !== undefined) options.reasoningEffort = selection.reasoningEffort

  let text = ''
  let finish
  try {
    for await (const chunk of llm.stream(options)) {
      if (chunk.type === 'text-delta' && typeof chunk.text === 'string') text += chunk.text
      else if (chunk.type === 'finish') finish = chunk
    }
  } catch (error) {
    throw new HttpError(502, `模型生成分片策略失败：${errorText(error)}`, 'planner-failed')
  }
  if (finish !== undefined) {
    const kind = finish.reason?.kind
    if (kind === 'error' || kind === 'aborted') {
      throw new HttpError(502, `模型生成分片策略失败：${finish.reason?.failure?.message ?? kind}`, 'planner-failed')
    }
  }
  let plan
  try {
    plan = parseChunkPlan(text)
  } catch (error) {
    throw new HttpError(502, `模型返回的分片策略无法使用：${error.message}`, 'planner-invalid')
  }
  return { ...plan, model: selection.model }
}

/** A resolved module path, cached for the life of this plugin activation. */
function makeRagLoader(ctx) {
  let cachedPath
  let cachedPromise

  function candidates() {
    const list = []
    const baseUrl = ctx.baseUrl ?? ctx.loader?.ctx?.baseUrl
    if (typeof baseUrl === 'string' && baseUrl !== '') {
      try {
        const directory = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`
        list.push({ baseUrl: directory, spec: new URL('package.json', directory).href })
      } catch {
        // A malformed base URL is not a candidate.
      }
    }
    if (typeof process.env.DSH_PROFILE_DIR === 'string' && process.env.DSH_PROFILE_DIR !== '') {
      list.push({
        baseUrl: pathToFileURL(path.join(process.env.DSH_PROFILE_DIR, 'package.json')).href,
        spec: pathToFileURL(path.join(process.env.DSH_PROFILE_DIR, 'package.json')).href,
      })
    }
    list.push({ baseUrl: import.meta.url, spec: import.meta.url })
    return list
  }

  function findEntry() {
    const loader = ctx.loader ?? ctx.get?.('loader')
    let found
    try {
      if (loader !== undefined && typeof loader.entries === 'function') {
        for (const entry of loader.entries()) {
          const options = entry?.options ?? {}
          const entryName = typeof options.name === 'string' ? options.name : ''
          const entryId = typeof options.id === 'string' ? options.id : ''
          const matches = RAG_PACKAGE_NAMES.includes(entryName)
            || entryName.endsWith('/dsh-local-rag')
            || entryId === 'dsh-local-rag'
            || entryId.endsWith(':dsh-local-rag')
          if (!matches) continue
          if (found === undefined || (Boolean(entry.disabled) === false && Boolean(found.disabled) === true)) found = entry
        }
      }
    } catch {
      // A missing or unloading loader leaves defaults in use.
    }
    return found
  }

  function entryPath() {
    if (cachedPath !== undefined) return cachedPath
    let lastError
    for (const candidate of candidates()) {
      try {
        const require = createRequire(candidate.spec)
        for (const packageName of RAG_PACKAGE_NAMES) {
          try {
            cachedPath = require.resolve(packageName)
            return cachedPath
          } catch (error) {
            lastError = error
          }
        }
      } catch (error) {
        lastError = error
      }
    }
    // The last-resort layout is the profile node_modules directory that the
    // config URL names, independent of Node's package-exports resolution.
    const baseUrl = ctx.baseUrl ?? ctx.loader?.ctx?.baseUrl
    if (typeof baseUrl === 'string' && baseUrl.startsWith('file:')) {
      for (const packageName of RAG_PACKAGE_NAMES) {
        try {
          const direct = path.join(fileURLToPath(baseUrl), 'node_modules', ...packageName.split('/'), 'index.js')
          if (fs.existsSync(direct)) {
            cachedPath = direct
            return cachedPath
          }
        } catch {
          // Try the next spelling and fall through to the diagnostic below.
        }
      }
    }
    throw new HttpError(503, `找不到已安装的 ${RAG_PACKAGE}。${lastError ? ` ${errorText(lastError)}` : ''}`, 'rag-missing')
  }

  function modules() {
    const resolvedPath = entryPath()
    if (cachedPromise === undefined) {
      const library = path.dirname(resolvedPath)
      cachedPromise = Promise.all([
        import(pathToFileURL(path.join(library, 'lib', 'config.js')).href),
        import(pathToFileURL(path.join(library, 'lib', 'database.js')).href),
        import(pathToFileURL(path.join(library, 'lib', 'chunker.js')).href),
        import(pathToFileURL(path.join(library, 'lib', 'indexer.js')).href),
        import(pathToFileURL(path.join(library, 'lib', 'extract.js')).href),
      ]).then(([config, database, chunker, indexer, extract]) => ({
        config,
        database,
        chunker,
        indexer,
        extract,
      })).catch(error => {
        cachedPromise = undefined
        throw new HttpError(503, `加载 @traxinu/dsh-local-rag 失败：${errorText(error)}`, 'rag-load-failed')
      })
    }
    return cachedPromise
  }

  async function get() {
    const entry = findEntry()
    const loaded = await modules()
    let config
    try {
      config = loaded.config.resolveRagConfig(entry?.options?.config ?? {})
    } catch (error) {
      throw new HttpError(500, `@traxinu/dsh-local-rag 的配置无效：${errorText(error)}`, 'rag-config-invalid')
    }
    return { mods: loaded, config, entry }
  }

  return { get }
}

export function apply(ctx) {
  let job = null
  let jobController = null
  const rag = makeRagLoader(ctx)

  function jobSnapshot() {
    if (job === null) return null
    return {
      id: job.id,
      status: job.status,
      phase: job.phase,
      startedAt: job.startedAt,
      finishedAt: job.finishedAt,
      error: job.error,
      maxChars: job.maxChars,
      overlapChars: job.overlapChars,
      strategy: job.strategy ?? 'headings',
      target: job.target ?? null,
      kind: job.kind ?? 'all',
      progress: job.progress,
      result: job.result,
    }
  }

  function startReindex(mods, config, params) {
    if (job !== null && job.status === 'running') {
      throw new HttpError(409, '已有索引任务在运行。', 'job-running')
    }
    const id = randomUUID()
    const controller = new AbortController()
    jobController = controller
    job = {
      id,
      status: 'running',
      phase: 'parsing',
      startedAt: new Date().toISOString(),
      finishedAt: null,
      error: null,
      progress: null,
      result: null,
      maxChars: params.maxChars,
      overlapChars: params.overlapChars,
      strategy: params.strategy,
      target: null,
      kind: 'all',
    }
    const reindexConfig = {
      ...config,
      maxChars: params.maxChars,
      overlapChars: params.overlapChars,
      strategy: params.strategy,
    }
    void (async () => {
      try {
        const result = await mods.indexer.reindexKnowledge(reindexConfig, {
          signal: controller.signal,
          onProgress: progress => {
            if (job === null || job.id !== id) return
            job.phase = 'embedding'
            job.progress = { phase: progress.phase, completed: progress.completed, total: progress.total }
          },
        })
        if (job === null || job.id !== id) return
        job = { ...job, status: 'done', phase: 'done', finishedAt: new Date().toISOString(), result }
        try {
          const settings = readSettings(config)
          writeSettings(config, {
            ...settings,
            lastReindex: { at: result.indexedAt, warnings: result.warnings },
          })
        } catch (error) {
          console.warn('dsh-local-knowledge-manager: could not save reindex warnings', error)
        }
      } catch (error) {
        if (job === null || job.id !== id) return
        const cancelled = controller.signal.aborted
        job = {
          ...job,
          status: cancelled ? 'cancelled' : 'error',
          phase: cancelled ? 'cancelled' : 'error',
          finishedAt: new Date().toISOString(),
          error: cancelled ? '已取消' : errorText(error),
        }
      } finally {
        if (job !== null && job.id === id) jobController = null
      }
    })()
    return job
  }

  function startDocumentUpdate(mods, config, params, docPath) {
    if (job !== null && job.status === 'running') {
      throw new HttpError(409, '已有索引任务在运行。', 'job-running')
    }
    const id = randomUUID()
    const controller = new AbortController()
    jobController = controller
    job = {
      id,
      status: 'running',
      phase: 'parsing',
      startedAt: new Date().toISOString(),
      finishedAt: null,
      error: null,
      progress: null,
      result: null,
      maxChars: params.maxChars,
      overlapChars: params.overlapChars,
      strategy: params.strategy,
      target: docPath,
      kind: 'document',
    }
    const updateConfig = {
      ...config,
      maxChars: params.maxChars,
      overlapChars: params.overlapChars,
      strategy: params.strategy,
    }
    void (async () => {
      try {
        const result = await mods.indexer.updateDocumentKnowledge(updateConfig, docPath, {
          signal: controller.signal,
          onProgress: progress => {
            if (job === null || job.id !== id) return
            job.phase = 'embedding'
            job.progress = { phase: progress.phase, completed: progress.completed, total: progress.total }
          },
        })
        if (job === null || job.id !== id) return
        job = { ...job, status: 'done', phase: 'done', finishedAt: new Date().toISOString(), result }
        try {
          const settings = readSettings(config)
          writeSettings(config, dropWarningsFor(settings, docPath))
        } catch (error) {
          console.warn('dsh-local-knowledge-manager: could not clear reindex warnings', error)
        }
      } catch (error) {
        if (job === null || job.id !== id) return
        const cancelled = controller.signal.aborted
        job = {
          ...job,
          status: cancelled ? 'cancelled' : 'error',
          phase: cancelled ? 'cancelled' : 'error',
          finishedAt: new Date().toISOString(),
          error: cancelled ? '已取消' : errorText(error),
        }
      } finally {
        if (job !== null && job.id === id) jobController = null
      }
    })()
    return job
  }

  function startSync(mods, config, params) {
    if (job !== null && job.status === 'running') {
      throw new HttpError(409, '已有索引任务在运行。', 'job-running')
    }
    const id = randomUUID()
    const controller = new AbortController()
    jobController = controller
    job = {
      id,
      status: 'running',
      phase: 'parsing',
      startedAt: new Date().toISOString(),
      finishedAt: null,
      error: null,
      progress: null,
      result: null,
      maxChars: params.maxChars,
      overlapChars: params.overlapChars,
      strategy: params.strategy,
      target: null,
      kind: 'sync',
    }
    const syncConfig = {
      ...config,
      maxChars: params.maxChars,
      overlapChars: params.overlapChars,
      strategy: params.strategy,
    }
    void (async () => {
      try {
        const result = await mods.indexer.syncKnowledge(syncConfig, {
          signal: controller.signal,
          onProgress: progress => {
            if (job === null || job.id !== id) return
            job.phase = 'sync'
            job.progress = { phase: progress.phase, completed: progress.completed, total: progress.total }
          },
        })
        if (job === null || job.id !== id) return
        job = { ...job, status: 'done', phase: 'done', finishedAt: new Date().toISOString(), result }
        try {
          const settings = readSettings(config)
          writeSettings(config, {
            ...settings,
            lastReindex: { at: result.indexedAt ?? new Date().toISOString(), warnings: result.warnings },
          })
        } catch (error) {
          console.warn('dsh-local-knowledge-manager: could not save sync warnings', error)
        }
      } catch (error) {
        if (job === null || job.id !== id) return
        const cancelled = controller.signal.aborted
        job = {
          ...job,
          status: cancelled ? 'cancelled' : 'error',
          phase: cancelled ? 'cancelled' : 'error',
          finishedAt: new Date().toISOString(),
          error: cancelled ? '已取消' : errorText(error),
        }
      } finally {
        if (job !== null && job.id === id) jobController = null
      }
    })()
    return job
  }

  function buildIssueResolver(lastReindex) {
    const warnings = Array.isArray(lastReindex?.warnings) ? lastReindex.warnings : []
    const atMs = typeof lastReindex?.at === 'string' ? Date.parse(lastReindex.at) : Number.NaN
    return (docPath, mtimeMs) => {
      if (warnings.length === 0) return null
      if (Number.isFinite(atMs) && typeof mtimeMs === 'number' && mtimeMs > atMs + 1500) return null
      for (const warning of warnings) {
        // Only a document that was actually skipped is a parse failure.
        // Informational extractor notes (for example a blank slide or an
        // image-only page) must not turn the whole document into an error.
        if (warning.startsWith(`Skipped ${docPath}:`)) return warning
      }
      return null
    }
  }

  async function buildState() {
    const { mods, config, entry } = await rag.get()
    const settings = readSettings(config)
    const issueFor = buildIssueResolver(settings.lastReindex)

    let index = null
    let indexError = null
    const indexedDocuments = new Map()
    if (mods.database.indexFileExists(config.dbPath)) {
      let db
      try {
        db = mods.database.openRagDatabase(config.dbPath)
        index = mods.database.readIndexSummary(db)
        const rows = db.prepare(
          'SELECT path, title, sha256, bytes, mtime_ms, chunk_count, strategy, max_chars, overlap_chars, collection, tags '
          + 'FROM documents ORDER BY path',
        ).all()
        for (const row of rows) indexedDocuments.set(row.path, row)
      } catch (error) {
        indexError = errorText(error)
        index = null
        indexedDocuments.clear()
      } finally {
        try {
          db?.close()
        } catch {
          // The read result is already settled.
        }
      }
    }

    const diskDocuments = new Map()
    let files
    try {
      files = mods.chunker.listDocumentFiles(config.docsDir)
    } catch (error) {
      throw new HttpError(500, `读取文档目录失败：${errorText(error)}`, 'docs-dir-unreadable')
    }
    for (const absolute of files) {
      let stat
      try {
        stat = fs.statSync(absolute)
      } catch {
        continue
      }
      if (!stat.isFile()) continue
      const relative = path.relative(config.docsDir, absolute).split(path.sep).join('/')
      diskDocuments.set(relative, {
        path: relative,
        name: path.basename(relative),
        bytes: stat.size,
        mtimeMs: stat.mtimeMs,
      })
    }

    const paths = [...new Set([...diskDocuments.keys(), ...indexedDocuments.keys()])]
      .sort((left, right) => left.localeCompare(right))
    const counts = { disk: diskDocuments.size, indexed: 0, changed: 0, new: 0, error: 0, missing: 0 }
    const documents = []
    for (const docPath of paths) {
      const disk = diskDocuments.get(docPath)
      const indexed = indexedDocuments.get(docPath)
      let status
      let issue = null
      if (disk === undefined) {
        status = 'missing'
      } else {
        issue = issueFor(docPath, disk.mtimeMs)
        if (issue !== null) status = 'error'
        else if (indexed === undefined) status = 'new'
        else if (Number(indexed.bytes) !== disk.bytes
          || Math.abs(Number(indexed.mtime_ms) - disk.mtimeMs) > 1) status = 'changed'
        else if (indexed.strategy !== settings.strategy
          || Number(indexed.max_chars) !== settings.maxChars
          || Number(indexed.overlap_chars) !== settings.overlapChars) status = 'changed'
        else status = 'indexed'
      }
      counts[status] += 1
      documents.push({
        path: docPath,
        name: disk?.name ?? path.basename(docPath),
        title: typeof indexed?.title === 'string' && indexed.title !== '' ? indexed.title : path.basename(docPath),
        bytes: disk?.bytes ?? Number(indexed?.bytes ?? 0),
        mtimeMs: disk?.mtimeMs ?? (indexed?.mtime_ms === null || indexed?.mtime_ms === undefined ? null : Number(indexed.mtime_ms)),
        status,
        chunkCount: Number(indexed?.chunk_count ?? 0),
        issue,
        collection: indexed?.collection ?? '',
        tags: parseStoredTags(indexed?.tags),
      })
    }

    const configured = config.embedding
    let embedding
    if (configured === null || configured === undefined) {
      embedding = { configured: false }
    } else {
      const apiKeyEnv = configured.apiKeyEnv ?? null
      const apiKeyPresent = configured.apiKey !== undefined
        || (apiKeyEnv !== null ? Boolean(process.env[apiKeyEnv]) : Boolean(process.env.DSH_RAG_EMBEDDING_API_KEY))
      embedding = {
        configured: true,
        model: configured.model,
        baseURL: configured.baseURL,
        apiKeyEnv,
        apiKeyPresent,
        dimensions: configured.dimensions ?? null,
      }
    }

    return {
      docsDir: config.docsDir,
      dbPath: config.dbPath,
      settingsFile: settingsFileOf(config),
      settings: {
        maxChars: settings.maxChars,
        overlapChars: settings.overlapChars,
        strategy: settings.strategy,
        autoSync: settings.autoSync === true,
      },
      lastReindex: settings.lastReindex,
      defaults: { maxChars: config.maxChars, overlapChars: config.overlapChars, strategy: config.strategy },
      limits: { maxMaxChars: MAX_MAX_CHARS, previewChunkLimit: PREVIEW_CHUNK_LIMIT },
      maxFileBytes: config.maxFileBytes,
      extensions: [...mods.chunker.TEXT_EXTENSIONS].sort(),
      embedding,
      ocr: config.ocr?.enabled === true
        ? { configured: true, model: config.ocr.model }
        : { configured: false },
      rag: { installed: true, enabled: entry === undefined ? null : !entry.disabled },
      index: index === null ? null : { ...index, exists: true },
      indexError,
      counts,
      documents,
      job: jobSnapshot(),
    }
  }

  function removeDocumentFromIndex(mods, config, docPath) {
    if (!mods.database.indexFileExists(config.dbPath)) return { removed: false }
    const db = mods.database.openRagDatabase(config.dbPath)
    try {
      const exists = db.prepare('SELECT 1 AS found FROM documents WHERE path = ?').get(docPath)
      if (exists === undefined) return { removed: false }
      db.exec('BEGIN IMMEDIATE')
      try {
        const hashes = db.prepare('SELECT DISTINCT content_hash FROM chunks WHERE doc_path = ?').all(docPath)
        const chunkRows = db.prepare('SELECT id FROM chunks WHERE doc_path = ?').all(docPath)
        const deleteFts = db.prepare('DELETE FROM chunks_fts WHERE rowid = ?')
        for (const row of chunkRows) deleteFts.run(Number(row.id))
        const deleteOrphanEmbedding = db.prepare(
          'DELETE FROM embeddings WHERE content_hash = ? '
          + 'AND NOT EXISTS (SELECT 1 FROM chunks WHERE content_hash = ? AND doc_path <> ?)',
        )
        for (const row of hashes) deleteOrphanEmbedding.run(row.content_hash, row.content_hash, docPath)
        db.prepare('DELETE FROM documents WHERE path = ?').run(docPath)
        db.prepare("UPDATE meta SET value = (SELECT CAST(COUNT(*) AS TEXT) FROM documents) WHERE key = 'documents'").run()
        db.prepare("UPDATE meta SET value = (SELECT CAST(COUNT(*) AS TEXT) FROM chunks) WHERE key = 'chunks'").run()
        db.exec('COMMIT')
      } catch (error) {
        try {
          db.exec('ROLLBACK')
        } catch {
          // Keep the original error.
        }
        throw error
      }
      return { removed: true }
    } finally {
      db.close()
    }
  }

  async function handleChunks(url) {
    const query = (url.searchParams.get('q') ?? '').trim().slice(0, MAX_TEXT_QUERY)
    const docPath = (url.searchParams.get('doc') ?? '').trim()
    const collection = (url.searchParams.get('collection') ?? '').trim()
    const offset = parseChunkOffset(url.searchParams.get('offset'))
    const limit = parseChunkLimit(url.searchParams.get('limit'))
    const { mods, config } = await rag.get()
    if (!mods.database.indexFileExists(config.dbPath)) {
      return { items: [], total: 0, offset, limit }
    }
    const db = mods.database.openRagDatabase(config.dbPath)
    try {
      const where = []
      const params = []
      if (docPath !== '') {
        where.push('c.doc_path = ?')
        params.push(docPath)
      }
      if (collection !== '') {
        if (collection === '__none__') {
          where.push("COALESCE(d.collection, '') = ''")
        } else {
          where.push('d.collection = ?')
          params.push(collection)
        }
      }
      if (query !== '') {
        where.push(
          '(instr(lower(c.content), lower(?)) > 0 OR instr(lower(c.heading), lower(?)) > 0 '
          + 'OR instr(lower(COALESCE(d.title, \'\')), lower(?)) > 0 OR instr(lower(c.doc_path), lower(?)) > 0)',
        )
        params.push(query, query, query, query)
      }
      const clause = where.length === 0 ? '' : `WHERE ${where.join(' AND ')}`
      const total = Number(db.prepare(
        `SELECT COUNT(*) AS n FROM chunks c LEFT JOIN documents d ON d.path = c.doc_path ${clause}`,
      ).get(...params).n)
      const rows = db.prepare(
        'SELECT c.id, c.doc_path, c.ordinal, c.heading, c.content, c.line_start, c.line_end, '
        + 'COALESCE(d.title, c.doc_path) AS doc_title '
        + `FROM chunks c LEFT JOIN documents d ON d.path = c.doc_path ${clause} `
        + 'ORDER BY c.doc_path, c.ordinal LIMIT ? OFFSET ?',
      ).all(...params, limit, offset)
      return {
        total,
        offset,
        limit,
        items: rows.map(row => ({
          id: Number(row.id),
          docPath: row.doc_path,
          docTitle: row.doc_title,
          ordinal: Number(row.ordinal),
          heading: row.heading,
          content: row.content,
          lineStart: Number(row.line_start),
          lineEnd: Number(row.line_end),
        })),
      }
    } finally {
      db.close()
    }
  }

  async function handlePreview(body) {
    const docPath = requireString(body.path, '文档路径')
    const params = validateParams(body)
    const { mods, config } = await rag.get()
    const absolute = safeDocumentPath(config.docsDir, docPath)
    const supported = new Set(mods.chunker.listDocumentFiles(config.docsDir).map(value => path.resolve(value)))
    if (!supported.has(absolute)) {
      throw new HttpError(404, '文档不存在，或不是知识库支持的文档类型。', 'document-not-found')
    }
    let extracted
    try {
    extracted = await mods.extract.readDocumentText(absolute, {
      pythonPath: config.pythonPath,
      timeoutMs: config.extractTimeoutMs,
      ocr: config.ocr,
      dbPath: config.dbPath,
    })
    } catch (error) {
      throw new HttpError(422, `解析失败：${errorText(error)}`, 'parse-failed')
    }
    const parsed = mods.chunker.chunkDocument(absolute, extracted.text, params)
    const total = parsed.chunks.length
    return {
      path: docPath,
      title: parsed.title,
      maxChars: params.maxChars,
      overlapChars: params.overlapChars,
      strategy: params.strategy,
      total,
      shown: Math.min(total, PREVIEW_CHUNK_LIMIT),
      truncated: total > PREVIEW_CHUNK_LIMIT,
      textLength: extracted.text.length,
      warnings: extracted.warnings,
      chunks: parsed.chunks.slice(0, PREVIEW_CHUNK_LIMIT).map((chunk, ordinal) => ({
        ordinal,
        heading: chunk.heading,
        lineStart: chunk.lineStart,
        lineEnd: chunk.lineEnd,
        content: chunk.content,
        chars: chunk.content.length,
      })),
    }
  }

  async function handleUpload(req, res, url) {
    const { mods, config } = await rag.get()
    const uploadName = url.searchParams.get('name') ?? ''
    if (uploadName === '' || uploadName.length > 255 || uploadName.startsWith('.')
      || uploadName.includes('/') || uploadName.includes('\\') || uploadName.includes('\0')
      || /[\u0000-\u001f\u007f]/.test(uploadName) || path.basename(uploadName) !== uploadName) {
      req.resume()
      throw new HttpError(400, '文件名无效。请直接选择要上传的文件。', 'invalid-filename')
    }
    const extension = path.extname(uploadName).toLowerCase()
    if (!mods.chunker.TEXT_EXTENSIONS.has(extension)) {
      req.resume()
      throw new HttpError(415, `不支持的文件类型：${extension || '无扩展名'}。`, 'unsupported-type')
    }
    const overwrite = url.searchParams.get('overwrite') === '1'
    fs.mkdirSync(config.docsDir, { recursive: true })
    const target = path.join(config.docsDir, uploadName)
    let targetStat
    try {
      targetStat = fs.statSync(target)
    } catch {
      targetStat = undefined
    }
    if (targetStat !== undefined && !targetStat.isFile()) {
      req.resume()
      throw new HttpError(409, `目标已存在且不是普通文件：${uploadName}`, 'not-a-file')
    }
    if (targetStat !== undefined && !overwrite) {
      req.resume()
      throw new HttpError(409, `文件已存在：${uploadName}`, 'exists')
    }
    const temporary = path.join(config.docsDir, `.upload-${randomUUID()}.tmp`)
    try {
      const bytes = await writeUploadToTemporary(req, temporary, config.maxFileBytes)
      if (!overwrite) {
        try {
          fs.lstatSync(target)
          throw new HttpError(409, `文件已存在：${uploadName}`, 'exists')
        } catch (error) {
          if (error instanceof HttpError) throw error
          if (error?.code !== 'ENOENT') throw error
        }
      }
      fs.renameSync(temporary, target)
      sendJson(res, 200, { ok: true, path: uploadName, bytes })
    } catch (error) {
      try {
        fs.rmSync(temporary, { force: true })
      } catch {
        // Keep the original error.
      }
      throw error
    }
  }

  async function handleRequest(req, res, peer) {
    try {
      if (peer !== undefined && peer?.principal?.kind !== 'owner') {
        return sendJson(res, 403, { error: '需要本机所有者权限。', code: 'forbidden' })
      }
      const url = new URL(typeof req.url === 'string' ? req.url : '/', 'http://localhost')
      if (!url.pathname.startsWith(API_PREFIX)) {
        return sendJson(res, 404, { error: '未知接口。', code: 'not-found' })
      }
      const action = url.pathname.slice(API_PREFIX.length)
      const method = req.method ?? 'GET'

      if (action === 'state') {
        if (method !== 'GET' && method !== 'HEAD') return sendMethodNotAllowed(res, 'GET, HEAD')
        return sendJson(res, 200, await buildState())
      }
      if (action === 'chunks') {
        if (method !== 'GET' && method !== 'HEAD') return sendMethodNotAllowed(res, 'GET, HEAD')
        return sendJson(res, 200, await handleChunks(url))
      }
      if (method !== 'POST') return sendMethodNotAllowed(res, 'POST')

      switch (action) {
        case 'upload':
          return await handleUpload(req, res, url)
        case 'preview':
          return sendJson(res, 200, await handlePreview(await readJsonBody(req)))
        case 'plan-chunks': {
          const body = await readJsonBody(req)
          const description = requireString(body.description, '分片方式描述').trim().slice(0, 4000)
          const current = validateParams(body)
          const plan = await planChunkingWithModel(ctx, description, current)
          return sendJson(res, 200, { plan })
        }
        case 'update-document': {
          const body = await readJsonBody(req)
          const docPath = requireString(body.path, '文档路径')
          const params = validateParams(body)
          if (job !== null && job.status === 'running') {
            throw new HttpError(409, '已有索引任务在运行。', 'job-running')
          }
          const { mods, config } = await rag.get()
          const absolute = safeDocumentPath(config.docsDir, docPath)
          const relativePath = path.relative(config.docsDir, absolute).split(path.sep).join('/')
          const supported = mods.chunker.listDocumentFiles(config.docsDir)
            .some(value => path.resolve(value) === absolute)
          if (!supported) {
            throw new HttpError(404, '文档不存在，或不是知识库支持的文档类型。', 'document-not-found')
          }
          const settings = readSettings(config)
          try {
            writeSettings(config, {
              ...settings,
              maxChars: params.maxChars,
              overlapChars: params.overlapChars,
              strategy: params.strategy,
            })
          } catch (error) {
            throw new HttpError(500, `无法保存分片参数：${errorText(error)}`, 'settings-failed')
          }
          startDocumentUpdate(mods, config, params, relativePath)
          return sendJson(res, 202, { job: jobSnapshot() })
        }
        case 'update-document-meta': {
          const body = await readJsonBody(req)
          const docPath = requireString(body.path, '文档路径')
          if (body.collection !== undefined && typeof body.collection !== 'string') {
            throw new HttpError(400, '集合必须是字符串。', 'invalid-request')
          }
          if (body.tags !== undefined && !Array.isArray(body.tags) && typeof body.tags !== 'string') {
            throw new HttpError(400, '标签必须是字符串数组或逗号分隔字符串。', 'invalid-request')
          }
          if (job !== null && job.status === 'running') {
            throw new HttpError(409, '已有索引任务在运行。', 'job-running')
          }
          const { mods, config } = await rag.get()
          const absolute = safeDocumentPath(config.docsDir, docPath)
          const relativePath = path.relative(config.docsDir, absolute).split(path.sep).join('/')
          try {
            const result = mods.indexer.updateDocumentMetadata(config, relativePath, {
              ...(body.collection !== undefined ? { collection: body.collection } : {}),
              ...(body.tags !== undefined ? { tags: body.tags } : {}),
            })
            return sendJson(res, 200, result)
          } catch (error) {
            throw new HttpError(404, `无法保存集合与标签：${errorText(error)}`, 'metadata-failed')
          }
        }
        case 'set-auto-sync': {
          const body = await readJsonBody(req)
          if (typeof body.enabled !== 'boolean') {
            throw new HttpError(400, 'enabled 必须是布尔值。', 'invalid-request')
          }
          const { config } = await rag.get()
          const settings = readSettings(config)
          try {
            writeSettings(config, { ...settings, autoSync: body.enabled })
          } catch (error) {
            throw new HttpError(500, `无法保存自动同步设置：${errorText(error)}`, 'settings-failed')
          }
          return sendJson(res, 200, { autoSync: body.enabled })
        }
        case 'sync-changes': {
          const params = validateParams(await readJsonBody(req))
          const { mods, config } = await rag.get()
          if (job !== null && job.status === 'running') {
            throw new HttpError(409, '已有索引任务在运行。', 'job-running')
          }
          const settings = readSettings(config)
          try {
            writeSettings(config, {
              ...settings,
              maxChars: params.maxChars,
              overlapChars: params.overlapChars,
              strategy: params.strategy,
            })
          } catch (error) {
            throw new HttpError(500, `无法保存分片参数：${errorText(error)}`, 'settings-failed')
          }
          startSync(mods, config, params)
          return sendJson(res, 202, { job: jobSnapshot() })
        }
        case 'reindex': {
          const params = validateParams(await readJsonBody(req))
          const { mods, config } = await rag.get()
          if (job !== null && job.status === 'running') {
            throw new HttpError(409, '已有索引任务在运行。', 'job-running')
          }
          const settings = readSettings(config)
          try {
            writeSettings(config, {
              ...settings,
              maxChars: params.maxChars,
              overlapChars: params.overlapChars,
              strategy: params.strategy,
            })
          } catch (error) {
            throw new HttpError(500, `无法保存分片参数：${errorText(error)}`, 'settings-failed')
          }
          startReindex(mods, config, params)
          return sendJson(res, 202, { job: jobSnapshot() })
        }
        case 'reindex/cancel': {
          if (job === null || job.status !== 'running') {
            return sendJson(res, 200, { ok: true, cancelled: false, job: jobSnapshot() })
          }
          if (job.phase !== 'cancelling') {
            job.phase = 'cancelling'
            jobController?.abort(new Error('已取消'))
          }
          return sendJson(res, 200, { ok: true, cancelled: true, job: jobSnapshot() })
        }
        case 'delete-document': {
          const body = await readJsonBody(req)
          const docPath = requireString(body.path, '文档路径')
          if (job !== null && job.status === 'running') {
            throw new HttpError(409, '索引正在重建，完成后再删除文档。', 'job-running')
          }
          const { mods, config } = await rag.get()
          const absolute = safeDocumentPath(config.docsDir, docPath)
          const onDisk = mods.chunker.listDocumentFiles(config.docsDir)
            .some(value => path.resolve(value) === absolute)
          let inIndex = false
          if (mods.database.indexFileExists(config.dbPath)) {
            const db = mods.database.openRagDatabase(config.dbPath)
            try {
              inIndex = db.prepare('SELECT 1 AS found FROM documents WHERE path = ?').get(docPath) !== undefined
            } finally {
              db.close()
            }
          }
          if (!onDisk && !inIndex) {
            throw new HttpError(404, '文档不存在于知识库目录或索引中。', 'document-not-found')
          }
          let fileRemoved = false
          if (onDisk) {
            try {
              fs.unlinkSync(absolute)
              fileRemoved = true
            } catch (error) {
              if (error?.code !== 'ENOENT') {
                throw new HttpError(500, `删除源文件失败：${errorText(error)}`, 'delete-failed')
              }
            }
          }
          let indexEntryRemoved = false
          try {
            indexEntryRemoved = removeDocumentFromIndex(mods, config, docPath).removed
          } catch (error) {
            throw new HttpError(
              500,
              `文件${fileRemoved ? '已' : '未'}删除，但更新索引失败：${errorText(error)}。可重建索引修复。`,
              'index-delete-failed',
            )
          }
          try {
            const settings = readSettings(config)
            writeSettings(config, dropWarningsFor(settings, docPath))
          } catch {
            // Warnings are only advisory; the document deletion already succeeded.
          }
          // A completed job's counts predate this deletion; do not keep showing
          // that stale result after the index has changed.
          if (job !== null && job.status !== 'running') {
            job = null
            jobController = null
          }
          return sendJson(res, 200, { ok: true, fileRemoved, indexEntryRemoved })
        }
        case 'delete-index': {
          if (job !== null && job.status === 'running') {
            throw new HttpError(409, '索引正在重建，完成后再删除索引。', 'job-running')
          }
          const { mods, config } = await rag.get()
          const suffixes = ['', '-wal', '-shm', '-journal']
          for (const suffix of suffixes) {
            try {
              fs.rmSync(config.dbPath + suffix, { force: true })
            } catch (error) {
              throw new HttpError(500, `删除索引文件失败：${errorText(error)}`, 'delete-failed')
            }
          }
          const settings = readSettings(config)
          try {
            writeSettings(config, { ...settings, lastReindex: null })
          } catch {
            // The index is already gone; stale warnings cannot change that.
          }
          job = null
          jobController = null
          return sendJson(res, 200, { ok: true })
        }
        default:
          return sendJson(res, 404, { error: '未知接口。', code: 'not-found' })
      }
    } catch (error) {
      if (error instanceof HttpError) {
        return sendJson(res, error.status, { error: error.message, code: error.code })
      }
      console.error('dsh-local-knowledge-manager: request failed', error)
      return sendJson(res, 500, { error: `内部错误：${errorText(error)}`, code: 'internal' })
    }
  }

  let autoSyncChecking = false
  async function autoSyncTick() {
    if (autoSyncChecking) return
    if (job !== null && job.status === 'running') return
    autoSyncChecking = true
    try {
      const { mods, config } = await rag.get()
      const settings = readSettings(config)
      if (!settings.autoSync) return
      const state = await buildState()
      const pending = state.counts.changed + state.counts.new + state.counts.missing
      if (pending === 0) return
      startSync(mods, config, {
        maxChars: settings.maxChars,
        overlapChars: settings.overlapChars,
        strategy: settings.strategy,
      })
    } catch (error) {
      console.warn('dsh-local-knowledge-manager: auto sync check failed', error)
    } finally {
      autoSyncChecking = false
    }
  }

  ctx.effect(() => {
    const timer = setInterval(() => { void autoSyncTick() }, 10000)
    return () => clearInterval(timer)
  }, 'dsh-local-knowledge-manager: auto sync timer')

  ctx.effect(() => ctx.webServer.register({
    kind: 'prefix',
    path: API_ROUTE_PATH,
    auth: 'required',
    handler: handleRequest,
  }), 'dsh-local-knowledge-manager: API route')

  ctx.effect(() => () => {
    try {
      jobController?.abort(new Error('插件已卸载'))
    } catch {
      // Best effort teardown.
    }
    jobController = null
  }, 'dsh-local-knowledge-manager: abort running reindex on unload')
}
