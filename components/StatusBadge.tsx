import { ApprovalStatus, RequisitionStatus } from '@/types/database'

interface StatusBadgeProps {
  status: RequisitionStatus | ApprovalStatus
}

const STYLES: Record<string, string> = {
  pending: 'bg-amber-400/10 text-amber-300 border-amber-400/30',
  active: 'bg-[#4fd1c5]/20 text-[#4fd1c5] border-[#4fd1c5]/30',
  approved: 'bg-[#4fd1c5]/20 text-[#4fd1c5] border-[#4fd1c5]/30',
  rejected: 'bg-rose-500/10 text-rose-400 border-rose-500/30',
}

const LABELS: Record<string, string> = {
  pending: 'Pending',
  active: 'Active',
  approved: 'Approved',
  rejected: 'Rejected',
}

export default function StatusBadge({ status }: StatusBadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium font-mono ${STYLES[status]}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {LABELS[status]}
    </span>
  )
}