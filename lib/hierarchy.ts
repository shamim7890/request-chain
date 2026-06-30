import { ApproverRole } from '@/types/database'

// Fixed hierarchy. The requester chooses WHICH roles are required;
// the system always derives the ORDER from this mapping — it is
// never set by the requester. admin_chemist and admin_microbiology
// are peers (same tier) and can approve in either order, but both
// must clear before tier 2 can begin.
export const APPROVER_TIERS: Record<ApproverRole, number> = {
  admin_chemist: 1,
  admin_microbiology: 1,
  admin_manager: 2,
  admin_director: 3,
}

export const APPROVER_ROLES: ApproverRole[] = [
  'admin_chemist',
  'admin_microbiology',
  'admin_manager',
  'admin_director',
]

export const APPROVER_ROLE_LABELS: Record<ApproverRole, string> = {
  admin_chemist: 'Technical Manager — Chemistry',
  admin_microbiology: 'Technical Manager — Microbiology',
  admin_manager: 'Senior Assistant Director',
  admin_director: 'Quality Assurance Director',
}

export interface TierGroup {
  tier: number
  roles: ApproverRole[]
}

// Groups a set of selected roles into ordered tiers, e.g.
// ['admin_director', 'admin_chemist'] -> [{tier:1, roles:['admin_chemist']}, {tier:3, roles:['admin_director']}]
export function groupRolesByTier(selectedRoles: ApproverRole[]): TierGroup[] {
  const tierMap = new Map<number, ApproverRole[]>()

  for (const role of selectedRoles) {
    const tier = APPROVER_TIERS[role]
    const existing = tierMap.get(tier) ?? []
    existing.push(role)
    tierMap.set(tier, existing)
  }

  return Array.from(tierMap.entries())
    .sort(([tierA], [tierB]) => tierA - tierB)
    .map(([tier, roles]) => ({ tier, roles }))
}

export function isApproverRole(role: string | undefined): role is ApproverRole {
  return (
    role === 'admin_chemist' ||
    role === 'admin_microbiology' ||
    role === 'admin_manager' ||
    role === 'admin_director'
  )
}