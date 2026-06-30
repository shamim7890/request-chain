import { APPROVER_ROLE_LABELS, groupRolesByTier } from '@/lib/hierarchy'
import { RequisitionApprover, RequisitionStatus } from '@/types/database'
import StatusBadge from './StatusBadge'

interface ApprovalStepperProps {
  approvers: RequisitionApprover[]
  currentTier: number
  status: RequisitionStatus
}

export default function ApprovalStepper({ approvers, currentTier, status }: ApprovalStepperProps) {
  const tierGroups = groupRolesByTier(approvers.map((approver) => approver.role))

  return (
    <ol className="space-y-0">
      {tierGroups.map((group, index) => {
        const isLast = index === tierGroups.length - 1
        const tierApprovers = approvers.filter((approver) => group.roles.includes(approver.role))
        const isCurrentTier = status === 'pending' && group.tier === currentTier
        const isPastTier = group.tier < currentTier || status === 'active'
        const isRejectedHere = tierApprovers.some((approver) => approver.status === 'rejected')

        return (
          <li key={group.tier} className="relative flex gap-4 pb-8 last:pb-0">
            {!isLast && (
              <span
                className={`absolute left-[15px] top-8 h-[calc(100%-1.5rem)] w-px ${
                  isPastTier && !isRejectedHere ? 'bg-[#4fd1c5]/40' : 'bg-[#1d3a40]'
                }`}
              />
            )}
            <span
              className={`relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-xs font-semibold font-mono ${
                isRejectedHere
                  ? 'border-rose-500/40 bg-rose-500/10 text-rose-400'
                  : isPastTier
                    ? 'border-[#4fd1c5]/40 bg-[#4fd1c5]/10 text-[#4fd1c5]'
                    : isCurrentTier
                      ? 'border-[#4fd1c5] bg-[#4fd1c5] text-[#0d2027]'
                      : 'border-[#1d3a40] bg-[#0d2027] text-[#5e8488]'
              }`}
            >
              {group.tier}
            </span>

            <div className="flex-1 space-y-2">
              <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-[#5e8488] font-mono">
                Tier {group.tier}{group.roles.length > 1 ? ' · parallel' : ''}
              </p>
              <div className="space-y-2">
                {group.roles.map((role) => {
                  const approver = approvers.find((a) => a.role === role)
                  if (!approver) return null
                  return (
                    <div
                      key={role}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#1d3a40] bg-[#10282f] px-3.5 py-3"
                    >
                      <div>
                        <p className="text-sm font-medium text-[#e6f1f2]">
                          {APPROVER_ROLE_LABELS[role]}
                        </p>
                        {approver.acted_by_name && (
                          <p className="text-xs text-[#5e8488] font-mono">
                            {approver.status === 'rejected' ? 'Rejected' : 'Approved'} by {approver.acted_by_name}
                          </p>
                        )}
                        {approver.comment && (
                          <p className="mt-0.5 text-xs italic text-[#7fa8ab]">"{approver.comment}"</p>
                        )}
                      </div>
                      <StatusBadge status={approver.status} />
                    </div>
                  )
                })}
              </div>
            </div>
          </li>
        )
      })}
    </ol>
  )
}