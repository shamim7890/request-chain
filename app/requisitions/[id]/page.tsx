import { notFound, redirect } from 'next/navigation'
import { auth } from '@clerk/nextjs/server'
import { supabase } from '@/lib/supabase'
import { getCurrentApproverRole } from '@/utils/roles'
import { RequisitionWithApprovers } from '@/types/database'
import StatusBadge from '@/components/StatusBadge'
import ApprovalStepper from '@/components/ApprovalStepper'
import ApprovalActions from '@/components/ApprovalActions'

interface RequisitionDetailPageProps {
  params: Promise<{ id: string }>
}

export default async function RequisitionDetailPage({ params }: RequisitionDetailPageProps) {
  const { userId } = await auth()
  if (!userId) {
    redirect('/sign-in')
  }

  const { id } = await params

  const { data: requisition } = await supabase
    .from('requisitions')
    .select('*, requisition_approvers(*)')
    .eq('id', id)
    .single<RequisitionWithApprovers>()

  if (!requisition) {
    notFound()
  }

  const approverRole = await getCurrentApproverRole()
  const myApproverRow = requisition.requisition_approvers.find(
    (approver) => approver.role === approverRole,
  )
  const canAct =
    requisition.status === 'pending' &&
    myApproverRow !== undefined &&
    myApproverRow.status === 'pending' &&
    myApproverRow.tier === requisition.current_tier

  return (
    <div className="min-h-full bg-[#0a1a1f]">
      <div className="mx-auto max-w-2xl px-4 py-12">
        <div className="mb-8 flex items-start justify-between gap-4">
          <div>
            <p className="text-[10px] uppercase tracking-[0.2em] text-[#4fd1c5] font-mono leading-none mb-1.5">
              Requisitions
            </p>
            <h1 className="text-2xl font-semibold text-[#e6f1f2]">{requisition.item_name}</h1>
            <p className="mt-1 text-sm text-[#7fa8ab]">
              {requisition.quantity} {requisition.unit} · requested by {requisition.requester_name}{' '}
              on {new Date(requisition.created_at).toLocaleDateString()}
            </p>
          </div>
          <StatusBadge status={requisition.status} />
        </div>

        {requisition.notes && (
          <div className="mb-8 rounded-lg border border-[#1d3a40] bg-[#10282f] p-4">
            <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-[#5e8488] font-mono">
              Notes
            </p>
            <p className="mt-1 text-sm text-[#a8c5c8]">{requisition.notes}</p>
          </div>
        )}

        <div className="mb-8">
          <h2 className="mb-4 text-[10px] font-semibold uppercase tracking-[0.15em] text-[#5e8488] font-mono">
            Approval chain
          </h2>
          <ApprovalStepper
            approvers={requisition.requisition_approvers}
            currentTier={requisition.current_tier}
            status={requisition.status}
          />
        </div>

        {canAct && <ApprovalActions requisitionId={requisition.id} />}
      </div>
    </div>
  )
}