import assert from 'node:assert/strict'
import { test } from 'node:test'

import { isHiddenAdmin } from './hidden.ts'

test('hides the vendor logins whatever their case or spacing', () => {
  assert.equal(isHiddenAdmin({ user: { username: 'chukwudi.aniegboka@netpro.africa' } }), true)
  assert.equal(isHiddenAdmin({ user: { username: ' AniegbokaChukwudi@gmail.com ' } }), true)
})

test('keeps every other office record, and one with no login', () => {
  assert.equal(isHiddenAdmin({ user: { username: 'bursar@tss.sch.ng' } }), false)
  assert.equal(isHiddenAdmin({ user: null }), false)
  assert.equal(isHiddenAdmin({}), false)
})
