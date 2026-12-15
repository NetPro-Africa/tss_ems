import { request } from '../client'
import type { Id } from '../types'
import { guardiansOf } from './guardian-read'
import type { GuardianBody } from './types'

/**
 * A student's guardians. Every path is keyed by the student — there is no
 * school-wide list, which is why these are read on the query path rather than
 * held as a set on the device (see the Guardians tab in `students.ts`).
 */
export const guardiansService = {
  forStudent: (studentId: Id) =>
    request<unknown>(`guardians/students/${studentId}`).then(guardiansOf),

  /** Answer unseen — see `types.ts`. */
  add: (studentId: Id, body: GuardianBody) =>
    request<unknown>(`guardians/students/${studentId}`, { method: 'POST', body }),

  remove: (studentId: Id, guardianId: Id) =>
    request<unknown>(`guardians/students/${studentId}/${guardianId}`, { method: 'DELETE' }),
}
