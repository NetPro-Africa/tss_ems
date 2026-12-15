/**
 * Importing a class register from a CSV — `POST /students/import`.
 *
 * Pure, so the three things that can go wrong without anybody noticing are
 * tested: the names the body travels under, the columns of the template the
 * office fills in, and how the school's answer is read back.
 */

/**
 * The columns the school's import reads, word for word and in order — the
 * header row of the template the school handed over. Changing one here
 * changes the file every office downloads, so it is pinned by a test.
 */
export const ROSTER_COLUMNS = [
  'First name',
  'Last name',
  'Middle name (optional)',
  'Date of birth',
  'Gender',
  'Address',
] as const

/**
 * The template: the header row alone. The school's own copy carries a sample
 * pupil beneath it, which is left out on purpose — a sheet filled in around
 * that row and uploaded as it stood would enrol the sample as a real child.
 * The hint on the field shows the same row as an example instead.
 */
export function rosterTemplate(): string {
  return `${ROSTER_COLUMNS.join(',')}\r\n`
}

/** Named for the arm, so three of these in a Downloads folder can be told apart. */
export function rosterTemplateName(arm?: string): string {
  const slug = (arm ?? '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
  return slug ? `class-register-${slug}.csv` : 'class-register-template.csv'
}

export type ImportValues = {
  roster?: unknown
  department_id?: unknown
  class_arm_id?: unknown
}

/** The multipart body, under the school's own field names. */
export function importBody<F>(
  values: ImportValues,
  isFile: (value: unknown) => value is F,
): { roster: F; department_id: string; class_arm_id: string } {
  if (!isFile(values.roster)) throw new Error('Choose the CSV file to import.')
  return {
    roster: values.roster,
    department_id: String(values.department_id ?? ''),
    class_arm_id: String(values.class_arm_id ?? ''),
  }
}

type Bag = Record<string, unknown>

const isBag = (value: unknown): value is Bag =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

/** Keys an answer might count the enrolled under. Unseen — see the service. */
const IMPORTED_KEYS = [
  'imported',
  'imported_count',
  'created',
  'created_count',
  'inserted',
  'success_count',
  'successful',
  'students',
]

/** Keys an answer might list the refused rows under. */
const REJECTED_KEYS = [
  'failed',
  'failures',
  'failed_rows',
  'rejected',
  'skipped',
  'invalid',
  'errors',
]

/** A figure, whether the answer counted it or listed it. */
function countOf(value: unknown): number | undefined {
  if (Array.isArray(value)) return value.length
  if (typeof value === 'number' && Number.isFinite(value)) return value
  if (typeof value === 'string' && /^\d+$/.test(value.trim())) return Number(value)
  return undefined
}

function firstText(bag: Bag, keys: string[]): string | undefined {
  for (const key of keys) {
    const value = bag[key]
    if (typeof value === 'string' && value.trim()) return value.trim()
    if (typeof value === 'number') return String(value)
    if (Array.isArray(value)) {
      const words = value.filter((one) => typeof one === 'string' && one.trim())
      if (words.length) return words.join('; ')
    }
    // `{field: ['message']}` — the validator's own shape, one row's worth.
    if (isBag(value)) {
      const words = Object.values(value)
        .flat()
        .filter((one): one is string => typeof one === 'string' && Boolean(one.trim()))
      if (words.length) return words.join('; ')
    }
  }
  return undefined
}

/** One refused row as a line a person can act on. */
function rejectedLine(item: unknown): string {
  if (typeof item === 'string') return item
  if (!isBag(item)) return 'A row the school did not accept'
  const row = firstText(item, ['row', 'line', 'row_number', 'line_number'])
  const name = [
    firstText(item, ['fname', 'first_name', 'First name']),
    firstText(item, ['lname', 'last_name', 'Last name']),
  ]
    .filter(Boolean)
    .join(' ')
  const who = [row ? `Row ${row}` : '', name].filter(Boolean).join(' · ')
  const reason =
    firstText(item, ['reason', 'message', 'error', 'errors']) ?? 'Not accepted by the school'
  return who ? `${who} — ${reason}` : reason
}

export type ImportOutcome = {
  message: string
  /** One line per row the school refused, where it said which. */
  failures: string[]
}

/**
 * The school's answer, read without trusting a shape nobody has seen.
 *
 * Never names a figure it did not read: "0 students imported" off an answer
 * that simply spelled the count differently would send the office to import
 * the whole sheet a second time.
 */
export function importOutcome(answer: unknown, arm?: string): ImportOutcome {
  const where = arm ? ` into ${arm}` : ''
  const bag = isBag(answer) ? answer : {}

  let imported: number | undefined
  for (const key of IMPORTED_KEYS) {
    imported = countOf(bag[key])
    if (imported !== undefined) break
  }

  let failures: string[] = []
  let refused: number | undefined
  for (const key of REJECTED_KEYS) {
    const value = bag[key]
    if (Array.isArray(value) && value.length) {
      failures = value.map(rejectedLine)
      break
    }
    const counted = countOf(value)
    if (counted) {
      refused = counted
      break
    }
  }

  const head =
    imported === undefined
      ? `The school took the register${where}. Check the student list for the new names.`
      : `${imported} ${imported === 1 ? 'student' : 'students'} imported${where}`
  // A count of refusals with no list says how many, since it cannot say which.
  const tail = refused
    ? `${head.endsWith('.') ? '' : '.'} ${refused} ${refused === 1 ? 'row was' : 'rows were'} not accepted.`
    : ''

  return { message: `${head}${tail}`, failures }
}
