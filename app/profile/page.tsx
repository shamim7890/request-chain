import { auth, currentUser } from '@clerk/nextjs/server'
import { redirect } from 'next/navigation'
import ProfileManager from '@/components/ProfileManager'
import { getCurrentRole } from '@/utils/roles'

const ROLE_LABELS: Record<string, string> = {
  admin: 'Administrator',
  store_officer: 'Store Officer',
  analyst: 'Analyst',
  admin_chemist: 'Technical Manager — Chemistry',
  admin_microbiology: 'Technical Manager — Microbiology',
  admin_manager: 'Senior Assistant Director',
  admin_director: 'Quality Assurance Director',
}

export default async function ProfilePage() {
  const { userId } = await auth()
  if (!userId) {
    redirect('/sign-in')
  }

  const user = await currentUser()
  const role = await getCurrentRole()

  const fullName =
    user && (`${user.firstName ?? ''} ${user.lastName ?? ''}`.trim() || user.username)
  const email = user?.primaryEmailAddress?.emailAddress
  const joinedAt = user?.createdAt ? new Date(user.createdAt) : null

  return (
    <div className="min-h-full bg-[#0a1a1f]">
      <div className="mx-auto max-w-3xl px-4 py-12">
        <div className="mb-8">
          <p className="mb-1.5 text-[10px] uppercase tracking-[0.2em] text-[#4fd1c5] font-mono leading-none">
            Account
          </p>
          <h1 className="text-2xl font-semibold text-[#e6f1f2]">Profile</h1>
          <p className="mt-1 text-sm text-[#7fa8ab]">
            View your account details and manage your sign-in settings.
          </p>
        </div>

        <div className="mb-8 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-lg border border-[#1d3a40] bg-[#10282f] p-4">
            <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-[#5e8488] font-mono">
              Name
            </p>
            <p className="mt-1.5 text-sm text-[#e6f1f2]">{fullName || '—'}</p>
          </div>

          <div className="rounded-lg border border-[#1d3a40] bg-[#10282f] p-4">
            <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-[#5e8488] font-mono">
              Email
            </p>
            <p className="mt-1.5 truncate text-sm text-[#e6f1f2]">{email || '—'}</p>
          </div>

          <div className="rounded-lg border border-[#1d3a40] bg-[#10282f] p-4">
            <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-[#5e8488] font-mono">
              Role
            </p>
            <p className="mt-1.5 text-sm text-[#4fd1c5]">
              {role ? (ROLE_LABELS[role] ?? role) : 'No role assigned'}
            </p>
          </div>
        </div>

        {joinedAt && (
          <p className="mb-8 text-xs text-[#5e8488] font-mono">
            Member since {joinedAt.toLocaleDateString()}
          </p>
        )}

        <div className="rounded-lg border border-[#1d3a40] bg-[#10282f] p-1 sm:p-2">
          <ProfileManager />
        </div>
      </div>
    </div>
  )
}