/**
 * Office accounts the portal never lists.
 *
 * These are the vendor's own logins (NetPro's support and setup accounts),
 * not the school's staff, so the office should not see them on its registers
 * or count them in its figures. Matched on the login address, which is the
 * one thing about them that does not change when somebody edits the record.
 *
 * This is presentation only: the school's server still holds them and still
 * answers for them, and they can still sign in.
 */
const HIDDEN_LOGINS: ReadonlySet<string> = new Set([
  'chukwudi.aniegboka@netpro.africa',
  'aniegbokachukwudi@gmail.com',
])

type WithLogin = { user?: { username?: string | null } | null }

export function isHiddenAdmin(admin: WithLogin): boolean {
  const login = admin.user?.username?.trim().toLowerCase()
  return login ? HIDDEN_LOGINS.has(login) : false
}
