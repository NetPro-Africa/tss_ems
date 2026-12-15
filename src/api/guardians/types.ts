/**
 * A person the school may contact about one student — an aunt, a driver, a
 * neighbour as well as a father or mother — kept on the student rather than
 * as a household (`sparents`). `GET /guardians/students/{studentId}`.
 *
 * **Written from the request alone.** On 2026-11-20 none of the three paths
 * existed on the live school ("No API endpoint matches"), so what they answer
 * with has not been seen. The body below is the one the school documented for
 * `POST`; the record is read tolerantly by `guardian-read.ts`, which is the
 * first thing to correct once a real answer has been read.
 */
export type GuardianBody = {
  name: string
  email: string
  phone: string
  /** Free text — "Aunt", "Father". The school's example sends "Aunt". */
  relationship: string
  /** Sent as an empty string where none was given, as the example does. */
  address: string
}

/** One guardian as this app holds it, whatever the endpoint called each field. */
export type Guardian = {
  id: string
  name: string
  email: string
  phone: string
  relationship: string
  address: string
}
