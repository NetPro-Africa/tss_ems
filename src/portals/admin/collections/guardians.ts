import { guardiansService } from '@/api/guardians/service'
import { enqueue } from '@/db/drain'
import { WRITE } from '@/db/ids'
import { newLocalKey } from '@/db/outbox'
import type { CollectionDef } from '@/features/collections/types'
import { guardianBody, guardianRow, parseGuardianKey, RELATIONSHIPS, removable } from './guardian-row'

/**
 * A student's guardian — a person the school may call about one child.
 *
 * No register of its own, like a teacher's topics: every guardian belongs to a
 * student, so they are read and added from the student's Guardians tab (see
 * `students.ts`), and this is where one guardian's page and the add form live.
 *
 * Added and removed, never edited: the school has `POST` and `DELETE` for a
 * student's guardian and nothing to change one with, so a number typed wrong
 * is corrected by removing the guardian and adding them again. Both writes
 * queue, so a guardian can be put on file with no connection.
 */
export const studentGuardians: CollectionDef = {
  id: 'student-guardians',
  path: '/admin/students',
  homeLabel: 'students',
  // `path` is part of the key a collection's rows are cached under, and this
  // shares the students'.
  scope: 'student-guardians',
  editable: false,
  kicker: 'Students',
  title: 'Guardians',
  description: 'The people the school may contact about a student.',
  action: 'Add guardian',
  searchHint: 'Search name',
  searchable: false,
  footer: 'Guardians on file',
  emptyTitle: 'No guardians on file',
  emptyBody: 'Add a guardian from the student’s own page.',
  noun: 'guardian',
  nameKey: 'name',
  columns: [
    { key: 'name', label: 'Name', cardRole: 'title' },
    { key: 'relationship', label: 'Relationship', cardRole: 'subtitle' },
    { key: 'phone', label: 'Phone' },
  ],
  detail: [
    { key: 'name', label: 'Name' },
    { key: 'relationship', label: 'Relationship' },
    { key: 'phone', label: 'Phone' },
    { key: 'email', label: 'Email' },
    { key: 'address', label: 'Address' },
  ],
  // One guardian is read out of the student's list: there is no path that
  // answers for a guardian alone. A link opened cold works the same way.
  record: async (recordId) => {
    const key = parseGuardianKey(recordId)
    if (!key) return undefined
    const all = await guardiansService.forStudent(key.studentId)
    return all
      .map((one, place) => guardianRow(key.studentId, one, place))
      .find((row) => row.id === recordId)
  },
  queue: (values) => {
    const studentId = String(values.student_id ?? '').trim()
    const body = guardianBody(values)
    return enqueue({
      handler: WRITE.addGuardian,
      payload: { studentId, body },
      // The school issues the id, so the device names it in the meantime.
      targetKey: newLocalKey(),
      toast: { success: `${body.name} added as a guardian` },
      label: `Guardian “${body.name}”`,
    })
  },
  // A guardian whose id the school's answer did not carry is drawn but cannot
  // be removed — see `removable`.
  removeWhen: removable,
  removeBody: () =>
    'They will no longer be on file as somebody the school may contact about this student. You can add them again at any time.',
  queueRemove: (recordId) => {
    const key = parseGuardianKey(recordId)
    if (!key?.guardianId) throw new Error('This guardian cannot be removed from here.')
    return enqueue({
      handler: WRITE.removeGuardian,
      payload: { studentId: key.studentId, guardianId: key.guardianId },
      targetKey: recordId,
      toast: { success: 'Guardian removed' },
      label: 'Removing a guardian',
    })
  },
  form: [
    {
      title: 'Guardian',
      fields: [
        // Arrives already chosen from the student's page, and is shown rather
        // than asked. Opened any other way, it is a picker.
        { key: 'student_id', label: 'Student', required: true, optionsFrom: 'students', wide: true },
        { key: 'name', label: 'Full name', required: true, placeholder: 'Ngozi Okafor' },
        {
          key: 'relationship',
          label: 'Relationship to the student',
          required: true,
          // Picked rather than typed, so the same role reads the same way on
          // every child — the religion box was four spellings of one word
          // before it became a list. Sent as the word itself.
          options: [...RELATIONSHIPS],
        },
        {
          key: 'phone',
          label: 'Phone',
          required: true,
          numeric: true,
          placeholder: '0803 123 4567',
        },
        {
          key: 'email',
          label: 'Email',
          email: true,
          placeholder: 'ngozi.okafor@example.com',
          hint: 'Optional.',
        },
        {
          key: 'address',
          label: 'Address',
          wide: true,
          placeholder: '14 Douglas Road, Owerri',
          hint: 'Optional.',
        },
      ],
    },
  ],
}
