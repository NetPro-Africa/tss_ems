import type { Guardian } from './types.ts'

/**
 * Reads `GET /guardians/students/{id}` without trusting a shape nobody has
 * seen. See `types.ts` for why it is unseen.
 *
 * Two rules, both from CLAUDE.md's lending register, where a reader written
 * from a document drew "Student 12" borrowing "Book 2" and nothing complained:
 *
 * - **An answer that is not a list fails loudly.** Read as "no guardians", a
 *   wrong envelope would tell the office this child has nobody to call, which
 *   is the one wrong answer the tab must not give.
 * - **A row with no readable id is still drawn, but cannot be removed.** The
 *   delete names the guardian by id, and guessing one is how the wrong person
 *   gets taken off a child.
 */

type Bag = Record<string, unknown>

const isBag = (value: unknown): value is Bag =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

/** Where the list might sit, if the answer is not the list itself. */
const LIST_KEYS = ['guardians', 'student_guardians', 'items', 'data']

export class GuardianShapeError extends Error {
  constructor() {
    super('The school sent this student’s guardians in a shape this app cannot read.')
    this.name = 'GuardianShapeError'
  }
}

function listOf(answer: unknown): unknown[] {
  if (Array.isArray(answer)) return answer
  if (isBag(answer)) {
    for (const key of LIST_KEYS) {
      if (Array.isArray(answer[key])) return answer[key] as unknown[]
    }
  }
  throw new GuardianShapeError()
}

function textOf(bag: Bag, keys: string[]): string {
  for (const key of keys) {
    const value = bag[key]
    if (typeof value === 'string' && value.trim()) return value.trim()
    if (typeof value === 'number' && Number.isFinite(value)) return String(value)
  }
  return ''
}

/** One guardian, where a row is a guardian at all. */
export function guardianOf(row: unknown): Guardian | undefined {
  if (!isBag(row)) return undefined
  // A link row may carry the person nested under `guardian` beside its own id.
  const person = isBag(row.guardian) ? { ...row, ...row.guardian } : row
  return {
    id: textOf(person, ['guardian_id', 'id']),
    name: textOf(person, ['name', 'fullname', 'full_name']),
    email: textOf(person, ['email', 'email_address']),
    phone: textOf(person, ['phone', 'phone_number', 'telephone']),
    relationship: textOf(person, ['relationship', 'relation']),
    address: textOf(person, ['address']),
  }
}

export function guardiansOf(answer: unknown): Guardian[] {
  return listOf(answer)
    .map(guardianOf)
    .filter((one): one is Guardian => one !== undefined)
}
