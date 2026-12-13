// Run the model and presentation tests without loading Orca or its trusted worker.
import { existsSync } from 'node:fs'
import { registerHooks } from 'node:module'

const testing = 'data:text/javascript,export { strict as assert } from "node:assert"; export { test } from "node:test";'
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === 'orca/testing') return { url: testing, shortCircuit: true }
    if (specifier.startsWith('.') && context.parentURL?.startsWith('file:')) {
      const ts = new URL(specifier + '.ts', context.parentURL)
      if (existsSync(ts)) return nextResolve(ts.href, context)
    }
    return nextResolve(specifier, context)
  },
})

for (const suite of [
  '../src/model/docs.test.ts',
  '../src/model/ledger.test.ts',
  '../src/model/workstream.test.ts',
  '../src/snapshot.test.ts',
  '../src/i18n.test.ts',
  '../src/status-bar.test.ts',
  '../src/worker-helpers.test.ts',
]) {
  await import(suite)
}
