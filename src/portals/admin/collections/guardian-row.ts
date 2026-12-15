import type { Guardian, GuardianBody } from '../../../api/guardians/types.ts'
import type { Row } from '../../../features/collections/types.ts'
import { BLANK } from '../../../features/collections/blank.ts'

/**
 * A student's guardian, as the student's Guardians tab and the guardian's own
 * page read it. Pure, so the record key — the one thing here that decides who
 * a delete reaches — is tested.
 */

/**
 * A guardian is only ever reached through a student: every path is
 * `guardians/students/{studentId}/…`. So the record id carries both, and the
 * guardian's page can be opened cold from its address.
 *
 * A row whose guardian id could not be read is keyed by its place in the list
 * instead (`#2`), so it can still be opened and read — and `removable` refuses
 * it, since a place in a list is not an id the school can delete by.
 */
const SEP = '~'
const PLACE = '#'

export function guardianKey(studentId: string, guardianId: string, place: number): string {
  return `${studentId}${SEP}${guardianId || `${PLACE}${place}`}`
}

export type GuardianKey = {
  studentId: string
  /** The school's id, or undefined where only the place in the list is known. */
  guardianId?: string
  place?: number
}

export function parseGuardianKey(key: string): GuardianKey | undefined {
  const at = key.indexOf(SEP)
  if (at <= 0) return undefined
  const studentId = key.slice(0, at)
  const rest = key.slice(at + 1)
  if (!rest) return undefined
  if (rest.startsWith(PLACE)) {
    const place = Number(rest.slice(PLACE.length))
    return Number.isInteger(place) && place >= 0 ? { studentId, place } : undefined
  }
  return { studentId, guardianId: rest }
}

/** Whether a delete can name this guardian. */
export function removable(row: Row): boolean {
  return Boolean(parseGuardianKey(row.id)?.guardianId)
}

/**
 * The roles the form offers, most common first. "Other" is the way through for
 * a family the list does not describe — a neighbour, a family friend.
 */
export const RELATIONSHIPS = [
  'Father',
  'Mother',
  'Guardian',
  'Grandparent',
  'Aunt',
  'Uncle',
  'Sibling',
  'Driver',
  'Other',
] as const

const shown = (value: string) => value || BLANK

export function guardianRow(studentId: string, guardian: Guardian, place: number): Row {
  return {
    id: guardianKey(studentId, guardian.id, place),
    // A guardian the school sent without a name is still somebody to call.
    name: guardian.name || 'Guardian',
    relationship: shown(guardian.relationship),
    phone: shown(guardian.phone),
    email: shown(guardian.email),
    address: shown(guardian.address),
    student_id: studentId,
  }
}

const text = (value: unknown) => String(value ?? '').trim()

/**
 * The body `POST /guardians/students/{id}` documents. Every key is sent, empty
 * ones as `""` — the school's own example sends `"address": ""` — rather than
 * dropped, since nobody has seen which of them the endpoint insists on.
 */
export function guardianBody(values: Record<string, unknown>): GuardianBody {
  return {
    name: text(values.name),
    email: text(values.email),
    phone: text(values.phone),
    relationship: text(values.relationship),
    address: text(values.address),
  }
}
