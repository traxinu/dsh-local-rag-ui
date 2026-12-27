import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const pkg = JSON.parse(await readFile(path.join(root, 'package.json'), 'utf8'))
const packageName = '@traxinu/dsh-local-rag-ui'

test('package manifest identifies the public bundle', () => {
  assert.equal(pkg.name, packageName)
  assert.equal(pkg.version, '1.3.0')
  assert.equal(pkg.license, 'MIT')
  assert.equal(pkg.dsh?.bundle?.patch, './cordis.patch.yml')
  assert.ok(pkg.dsh?.client?.inject?.includes('@deepseek-ai/dsh-client-ui-sidebar'))
})

test('host entry exports the manager plugin and chunk-plan helpers', async () => {
  const host = await import('../index.js')
  assert.equal(host.name, 'dsh-local-knowledge-manager')
  assert.deepEqual(host.inject, ['webServer', 'loader'])
  assert.equal(typeof host.apply, 'function')
  assert.equal(typeof host.parseChunkPlan, 'function')
  assert.equal(typeof host.planChunkingWithModel, 'function')
  assert.deepEqual(host.parseChunkPlan('```json\n{"strategy":"Headings","maxChars":600,"overlapChars":80,"explanation":"x"}\n```'), {
    strategy: 'headings',
    maxChars: 600,
    overlapChars: 80,
    explanation: 'x',
  })
})

test('client module registers the renamed plugin and its sidebar page slot', async () => {
  let definition
  globalThis.window = {
    __ModuleLoader__: {
      load(value) { definition = value },
    },
  }
  await import('../client.js')
  assert.equal(definition.id, packageName)

  const react = new Proxy({}, { get() { return function () {} } })
  const plugin = definition.factory(name => {
    if (name === 'react') return react
    throw new Error(`unexpected client dependency: ${name}`)
  })
  assert.deepEqual(plugin.inject, ['slots', 'locale', 'layout'])
  assert.equal(typeof plugin.apply, 'function')

  const registrations = []
  const ctx = {
    effect(fn) { const dispose = fn(); return typeof dispose === 'function' ? dispose : () => {} },
    locale: { register() { return () => {} }, bind() { return () => '' } },
    layout: { panelInfo: { getSnapshot() { return { activePanelId: null } } }, selectPanel() {} },
    slots: {
      inject(_name, callback) { return callback() },
      register(options) { registrations.push(options); return () => {} },
    },
  }
  plugin.apply(ctx)
  assert.deepEqual(registrations.map(item => item.name), ['main', 'sidebar.panellist'])
  assert.equal(registrations[0].key, packageName + ':knowledge')
  assert.equal(registrations[1].id, packageName + ':knowledge')
})
