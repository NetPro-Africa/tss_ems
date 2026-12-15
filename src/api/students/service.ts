import { bodyOrForm, paginated, request, toFormData } from '../client'
import type { Id } from '../types'
import type { Invoice } from '../invoices/types'
import type {
  ApplicationBody,
  PromoteStudentsBody,
  SetStudentStatusBody,
  Student,
  StudentBody,
  StudentListParams,
  StudentResult,
  StudentResultParams,
} from './types'

export const studentsService = {
  list: (params: StudentListParams = {}) =>
    request<Record<string, unknown>>('students', { query: { ...params } }).then((data) =>
      paginated<Student>(data, 'students'),
    ),

  /**
   * Everyone still sitting at `status: 'Applied'`. The envelope keys these
   * under `applicants`, not `students` — reading the wrong one gave back
   * undefined for every call.
   */
  applicants: (sessionId?: number) =>
    request<{ applicants: Student[] }>('students/applicants', {
      query: { session_id: sessionId },
    }).then((data) => data.applicants),

  /**
   * A family's application for a place. Public — nobody applying has an
   * account — and it lands as a student at `status: 'Applied'`, which is what
   * `applicants` above reads back for the office.
   */
  apply: (body: ApplicationBody) =>
    request<unknown>('students/apply', { method: 'POST', ...bodyOrForm(body) }),

  get: (id: Id) => request<{ student: Student }>(`students/${id}`).then((data) => data.student),

  /** Multipart where the office attached documents, JSON otherwise. */
  create: (body: StudentBody) =>
    request<{ student: Student }>('students', { method: 'POST', ...bodyOrForm(body) }),

  update: (id: Id, body: StudentBody) =>
    request<{ student: Student }>(`students/${id}`, { method: 'POST', body }),

  setStatus: (id: Id, body: SetStudentStatusBody) =>
    request<{ student: Student }>(`students/${id}/status`, { method: 'POST', body }),

  promote: (body: PromoteStudentsBody) =>
    request<unknown>('students/promote', { method: 'POST', body }),

  /**
   * A class register from a spreadsheet: one CSV, every row enrolled into the
   * class and arm named beside it. Multipart, under the school's own names.
   *
   * The answer is typed `unknown` on purpose: nobody has yet seen this
   * endpoint answer, so `importOutcome` reads it tolerantly rather than
   * trusting a shape. See `student-import.ts`.
   */
  import: (body: { roster: File; department_id: string; class_arm_id: string }) =>
    request<unknown>('students/import', { method: 'POST', form: toFormData(body) }),

  invoices: (id: Id) =>
    request<{ invoices: Invoice[] }>(`students/${id}/invoices`).then((data) => data.invoices),

  /** Approved results only. */
  results: (id: Id, params: StudentResultParams = {}) =>
    request<{ results: StudentResult[] }>(`students/${id}/results`, {
      query: { ...params },
    }).then((data) => data.results),
}
