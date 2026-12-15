import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  importBody,
  importOutcome,
  ROSTER_COLUMNS,
  rosterTemplate,
  rosterTemplateName,
} from './student-import.ts'

test('the template is the school’s header row, word for word, and nothing under it', () => {
  // Transcribed from class-register-template.csv as the school sent it.
  assert.equal(
    rosterTemplate(),
    'First name,Last name,Middle name (optional),Date of birth,Gender,Address\r\n',
  )
  assert.equal(ROSTER_COLUMNS.length, 6)
})

test('the template is named for the arm it was downloaded for', () => {
  assert.equal(rosterTemplateName('JSS 1A'), 'class-register-jss-1a.csv')
  assert.equal(rosterTemplateName(''), 'class-register-template.csv')
  assert.equal(rosterTemplateName(undefined), 'class-register-template.csv')
})

class FakeFile {}
const isFake = (value: unknown): value is FakeFile => value instanceof FakeFile

test('the body travels under the school’s own names', () => {
  const roster = new FakeFile()
  assert.deepEqual(importBody({ roster, department_id: '3', class_arm_id: '9' }, isFake), {
    roster,
    department_id: '3',
    class_arm_id: '9',
  })
})

test('no file, no request', () => {
  assert.throws(() => importBody({ roster: '', department_id: '3', class_arm_id: '9' }, isFake))
})

test('a counted answer is said with its count and the arm', () => {
  assert.equal(importOutcome({ imported: 12 }, 'JSS 1A').message, '12 students imported into JSS 1A')
  assert.equal(importOutcome({ created: [{ id: 1 }] }).message, '1 student imported')
})

test('an answer whose shape is unknown never invents a figure', () => {
  for (const answer of [null, undefined, 'ok', [], { done: true }]) {
    const outcome = importOutcome(answer, 'Gold arm')
    assert.doesNotMatch(outcome.message, /\d/, JSON.stringify(answer))
    assert.deepEqual(outcome.failures, [])
  }
})

test('refused rows become lines a person can fix', () => {
  const outcome = importOutcome({
    imported: 2,
    failed: [
      { row: 4, first_name: 'Chidi', last_name: 'Okafor', reason: 'Date of birth is not a date' },
      { line: 7, errors: { gender: ['Gender must be Male or Female'] } },
      'Row 9 has no last name',
    ],
  })
  assert.deepEqual(outcome.failures, [
    'Row 4 · Chidi Okafor — Date of birth is not a date',
    'Row 7 — Gender must be Male or Female',
    'Row 9 has no last name',
  ])
})

test('a count of refusals with no list says how many', () => {
  assert.equal(
    importOutcome({ imported: 10, skipped: 2 }).message,
    '10 students imported. 2 rows were not accepted.',
  )
})
