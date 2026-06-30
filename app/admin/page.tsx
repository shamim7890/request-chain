import { redirect } from 'next/navigation'
import { checkRole } from '@/utils/roles'
import { clerkClient } from '@clerk/nextjs/server'
import { removeRole, setRole } from './_actions'
import { Roles } from '@/types/globals'

// ─────────────────────────────────────────────────────────────────────────────
// Server action wrappers
// ─────────────────────────────────────────────────────────────────────────────

async function makeAdmin(formData: FormData) {
  'use server'
  await setRole(formData)
}

async function makeStoreOfficer(formData: FormData) {
  'use server'
  await setRole(formData)
}

async function makeAnalyst(formData: FormData) {
  'use server'
  await setRole(formData)
}

async function makeTechnicalManagerChemical(formData: FormData) {
  'use server'
  await setRole(formData)
}

async function makeTechnicalManagerMicroBiology(formData: FormData) {
  'use server'
  await setRole(formData)
}

async function makeSeniorAssistantDirector(formData: FormData) {
  'use server'
  await setRole(formData)
}

async function makeQualityAssuranceManager(formData: FormData) {
  'use server'
  await setRole(formData)
}

async function removeUserRole(formData: FormData) {
  'use server'
  await removeRole(formData)
}

// ─────────────────────────────────────────────────────────────────────────────
// Role badge
// ─────────────────────────────────────────────────────────────────────────────

const ROLE_BADGE_STYLES: Record<Roles, { bg: string; text: string; border: string }> = {
  admin:              { bg: '#2d1a4a', text: '#c9a8ff', border: '#7c3aed' },
  store_officer:      { bg: '#1a2a4a', text: '#7db8ff', border: '#3b82f6' },
  analyst:            { bg: '#16314a', text: '#a8c5c8', border: '#0284c7' },
  admin_chemist:      { bg: '#173a2a', text: '#7ee2a8', border: '#16a34a' },
  admin_microbiology: { bg: '#1a3a20', text: '#86efac', border: '#22c55e' },
  admin_manager:      { bg: '#1e2a4a', text: '#a5b4fc', border: '#6366f1' },
  admin_director:     { bg: '#0d2a2e', text: '#4fd1c5', border: '#0d9488' },
}

function RoleBadge({ role }: { role: string | undefined }) {
  if (!role) {
    return (
      <span
        className="text-xs font-mono px-2.5 py-1 rounded-full border"
        style={{ backgroundColor: '#10282f', color: '#5e8488', borderColor: '#2a4a4f' }}
      >
        none
      </span>
    )
  }

  const styles = ROLE_BADGE_STYLES[role as Roles] ?? {
    bg: '#10282f', text: '#a8c5c8', border: '#2a4a4f',
  }

  return (
    <span
      className="text-xs font-mono px-2.5 py-1 rounded-full border capitalize"
      style={{ backgroundColor: styles.bg, color: styles.text, borderColor: styles.border }}
    >
      {role.replace(/_/g, ' ')}
    </span>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// Role action button
// ─────────────────────────────────────────────────────────────────────────────

type ActionButtonVariant = 'teal' | 'purple' | 'blue' | 'green' | 'indigo' | 'danger' | 'muted'

const BUTTON_STYLES: Record<ActionButtonVariant, string> = {
  teal:   'bg-[#4fd1c5]/20 text-[#4fd1c5] border border-[#4fd1c5]/40 hover:bg-[#4fd1c5]/30',
  purple: 'bg-[#c9a8ff]/20 text-[#c9a8ff] border border-[#c9a8ff]/40 hover:bg-[#c9a8ff]/30',
  blue:   'bg-[#7db8ff]/20 text-[#7db8ff] border border-[#7db8ff]/40 hover:bg-[#7db8ff]/30',
  green:  'bg-[#7ee2a8]/20 text-[#7ee2a8] border border-[#7ee2a8]/40 hover:bg-[#7ee2a8]/30',
  indigo: 'bg-[#a5b4fc]/20 text-[#a5b4fc] border border-[#a5b4fc]/40 hover:bg-[#a5b4fc]/30',
  danger: 'bg-[#ff8a65]/20 text-[#ff8a65] border border-[#ff8a65]/40 hover:bg-[#ff8a65]/30',
  muted:  'bg-[#10282f] text-[#7fa8ab] border border-[#2a4a4f] hover:bg-[#1d3a40] hover:text-[#e6f1f2]',
}

function ActionButton({
  action,
  userId,
  role,
  label,
  variant,
}: {
  action: (formData: FormData) => Promise<void>
  userId: string
  role?: string
  label: string
  variant: ActionButtonVariant
}) {
  return (
    <form action={action}>
      <input type="hidden" name="id" value={userId} />
      {role && <input type="hidden" name="role" value={role} />}
      <button
        type="submit"
        className={`px-3 py-1 rounded-lg text-xs font-mono font-medium transition-colors ${BUTTON_STYLES[variant]}`}
      >
        {label}
      </button>
    </form>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// Page
// ─────────────────────────────────────────────────────────────────────────────

export default async function AdminDashboard() {
  // Fixed: was missing `await`, meaning the check never blocked access
  if (!(await checkRole('admin'))) {
    redirect('/')
  }

  const client = await clerkClient()

  const { data: users, totalCount } = await client.users.getUserList({
    limit: 100,
  })

  const today = new Date().toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })

  return (
    <div className="min-h-screen bg-[#0b1a1f] text-[#e6f1f2]">

      {/* ── Header ───────────────────────────────────────────────────── */}
      <header className="border-b border-[#1d3a40] bg-[#0d2027]/80 backdrop-blur sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-6 py-5 flex items-center justify-between flex-wrap gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-[#4fd1c5] font-mono mb-1">
              Fisheries Quality Control
            </p>
            <h1 className="text-2xl font-semibold tracking-tight">
              Admin Dashboard
            </h1>
            <p className="text-sm text-[#7fa8ab] mt-0.5">
              Manage user roles and permissions
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span
              className="text-xs font-mono px-3 py-1.5 rounded-full border border-[#2a4a4f] bg-[#10282f] text-[#7fa8ab]"
            >
              {today}
            </span>
            <span
              className="text-xs font-mono px-3 py-1.5 rounded-full border border-[#4fd1c5]/30 bg-[#4fd1c5]/10 text-[#4fd1c5]"
            >
              {totalCount} {totalCount === 1 ? 'user' : 'users'}
            </span>
          </div>
        </div>
      </header>

      {/* ── Main ─────────────────────────────────────────────────────── */}
      <main className="max-w-7xl mx-auto px-6 py-8">
        {users.length > 0 ? (
          <div className="rounded-lg border border-[#2a4a4f] bg-[#10282f] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-[#1d3a40]">
                    <th className="px-6 py-3 text-left text-xs font-semibold text-[#7fa8ab] uppercase tracking-widest font-mono">
                      User
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-[#7fa8ab] uppercase tracking-widest font-mono">
                      Email
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-[#7fa8ab] uppercase tracking-widest font-mono">
                      Current Role
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-[#7fa8ab] uppercase tracking-widest font-mono">
                      Assign Role
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((user) => {
                    const primaryEmail = user.emailAddresses.find(
                      (email) => email.id === user.primaryEmailAddressId
                    )?.emailAddress

                    const currentRole = user.publicMetadata.role as string | undefined

                    return (
                      <tr
                        key={user.id}
                        className="border-b border-[#1d3a40] last:border-0 hover:bg-[#0d2027] transition-colors"
                      >
                        {/* User cell */}
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center gap-3">
                            {user.imageUrl ? (
                              <img
                                className="h-9 w-9 rounded-full border border-[#2a4a4f]"
                                src={user.imageUrl}
                                alt={`${user.firstName ?? ''} ${user.lastName ?? ''}`}
                              />
                            ) : (
                              <div className="h-9 w-9 rounded-full border border-[#2a4a4f] bg-[#0d2027] flex items-center justify-center shrink-0">
                                <span className="text-xs font-semibold text-[#4fd1c5]">
                                  {user.firstName?.[0]}{user.lastName?.[0]}
                                </span>
                              </div>
                            )}
                            <div>
                              <p className="text-sm font-medium text-[#e6f1f2]">
                                {user.firstName} {user.lastName}
                              </p>
                              <p className="text-xs font-mono text-[#5e8488] mt-0.5">
                                {user.id.substring(0, 8)}…
                              </p>
                            </div>
                          </div>
                        </td>

                        {/* Email cell */}
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className="text-sm text-[#a8c5c8] font-mono">
                            {primaryEmail ?? '—'}
                          </span>
                        </td>

                        {/* Role badge cell */}
                        <td className="px-6 py-4 whitespace-nowrap">
                          <RoleBadge role={currentRole} />
                        </td>

                        {/* Actions cell */}
                        <td className="px-6 py-4">
                          <div className="flex flex-wrap gap-2">
                            <ActionButton action={makeAdmin}                    userId={user.id} role="admin"              label="Admin"        variant="purple" />
                            <ActionButton action={makeStoreOfficer}             userId={user.id} role="store_officer"      label="Store Officer" variant="blue"  />
                            <ActionButton action={makeAnalyst}                  userId={user.id} role="analyst"            label="Analyst"      variant="teal"   />
                            <ActionButton action={makeTechnicalManagerChemical} userId={user.id} role="admin_chemist"      label="TM(C)"        variant="green"  />
                            <ActionButton action={makeTechnicalManagerMicroBiology} userId={user.id} role="admin_microbiology" label="TM(M)"    variant="green"  />
                            <ActionButton action={makeSeniorAssistantDirector}  userId={user.id} role="admin_manager"     label="SAD"          variant="indigo" />
                            <ActionButton action={makeQualityAssuranceManager}  userId={user.id} role="admin_director"    label="QA Manager"   variant="teal"   />
                            <ActionButton action={removeUserRole}               userId={user.id}                          label="Remove"       variant="danger" />
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="rounded-lg border border-[#2a4a4f] bg-[#10282f] p-12 text-center">
            <p className="text-[#5e8488] font-mono text-sm">No users found in the system.</p>
          </div>
        )}
      </main>
    </div>
  )
}