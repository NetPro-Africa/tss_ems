import assert from 'node:assert/strict'
import { test } from 'node:test'
import { GuardianShapeError, guardiansOf } from '../../../api/guardians/guardian-read.ts'
import {
  guardianBody,
  guardianKey,
  guardianRow,
  parseGuardianKey,
  removable,
} from './guardian-row.ts'

const ngozi = {
  id: 5,
  name: 'Ngozi Okafor',
  email: 'ngozi.okafor@example.com',
  phone: '08031234567',
  relationship: 'Aunt',
  address: '',
}

test('the key carries the student and the guardian, and reads back', () => {
  assert.equal(guardianKey('12', '5', 0), '12~5')
  assert.deepEqual(parseGuardianKey('12~5'), { studentId: '12', guardianId: '5' })
})

test('a guardian with no readable id is keyed by place and cannot be removed', () => {
  const key = guardianKey('12', '', 2)
  assert.equal(key, '12~#2')
  assert.deepEqual(parseGuardianKey(key), { studentId: '12', place: 2 })
  assert.equal(removable({ id: key }), false)
  assert.equal(removable({ id: '12~5' }), true)
})

test('a malformed key names nobody', () => {
  for (const key of ['', '12', '~5', '12~', '12~#x', '12~#-1']) {
    assert.equal(parseGuardianKey(key), undefined, key)
  }
  assert.equal(removable({ id: 'local:abc' }), false)
})

test('a bare list of guardians is read field by field', () => {
  const [one] = guardiansOf([ngozi])
  assert.deepEqual(one, { ...ngozi, id: '5' })
})

test('the list is found under an envelope key too', () => {
  assert.equal(guardiansOf({ guardians: [ngozi] }).length, 1)
  assert.equal(guardiansOf({ student_guardians: [] }).length, 0)
})

test('a link row with the person nested under it reads the guardian’s own id', () => {
  const [one] = guardiansOf([{ id: 99, student_id: 12, guardian_id: 5, guardian: { name: 'Ngozi Okafor' } }])
  assert.equal(one?.id, '5')
  assert.equal(one?.name, 'Ngozi Okafor')
})

test('an answer that is not a list is a fault, never an empty tab', () => {
  for (const answer of [null, undefined, 'ok', { guardian: ngozi }, { count: 0 }]) {
    assert.throws(() => guardiansOf(answer), GuardianShapeError, JSON.stringify(answer))
  }
})

test('the row shows a dash for what the school left empty', () => {
  const row = guardianRow('12', { ...ngozi, id: '5' }, 0)
  assert.equal(row.id, '12~5')
  assert.equal(row.relationship, 'Aunt')
  assert.notEqual(row.address, '')
  assert.equal(row.student_id, '12')
})

test('the body is the school’s example, empties sent as empty strings', () => {
  assert.deepEqual(
    guardianBody({ name: ' Ngozi Okafor ', phone: '08031234567', relationship: 'Aunt', student_id: '12' }),
    { name: 'Ngozi Okafor', email: '', phone: '08031234567', relationship: 'Aunt', address: '' },
  )
})
