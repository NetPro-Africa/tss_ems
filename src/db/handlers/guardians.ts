import { guardiansService } from '@/api/guardians/service'
import type { GuardianBody } from '@/api/guardians/types'
import { WRITE } from '../ids'
import { noNewId } from '../new-id'
import { registerHandler } from '../registry'

/**
 * A student's guardians. Neither names a collection to refetch: a student's
 * guardians are read on the query path, not held as a set (see the Guardians
 * tab in `students.ts`), and `enqueue` drops the derived reads that tab
 * belongs to whether or not a set is named.
 *
 * Adding one is **not** idempotent — sent twice, the child has the same aunt
 * on file twice. It says `noNewId` because the answer is unseen: on
 * 2026-11-20 the path did not exist on the live school, so where it puts the
 * new guardian's id is unknown, and nothing depends on that id yet — a queued
 * guardian cannot be removed until the school has it (`unsynced.ts`), and by
 * then the tab has read the real id back. Replace this with `idUnder(...)`
 * once an answer has been read.
 */
registerHandler<{ studentId: string; body: GuardianBody }>(WRITE.addGuardian, {
  send: ({ studentId, body }) => guardiansService.add(studentId, body),
  idempotent: false,
  newId: noNewId,
})

/** Idempotent: taking somebody off twice leaves them off. */
registerHandler<{ studentId: string; guardianId: string }>(WRITE.removeGuardian, {
  send: ({ studentId, guardianId }) => guardiansService.remove(studentId, guardianId),
  idempotent: true,
})
