import Link from 'next/link'
import { auth } from '@clerk/nextjs/server'
import { redirect } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { getCurrentApproverRole, getCurrentRole } from '@/utils/roles'
import { RequisitionWithApprovers } from '@/types/database'
import StatusBadge from '@/components/StatusBadge'

function RequisitionRow({ requisition }: { requisition: RequisitionWithApprovers }) {
  return (
    <Link
      href={`/requisitions/${requisition.id}`}
      className="flex items-center justify-between gap-4 rounded-lg border border-[#1d3a40] bg-[#10282f] px-4 py-3.5 transition-colors hover:border-[#2a4a4f]"
    >
      <div className="min-w-0">
        <p className="truncate text-sm font-medium text-[#e6f1f2]">
          {requisition.item_name}{' '}
          <span className="font-normal text-[#5e8488]">
            · {requisition.quantity} {requisition.unit}
          </span>
        </p>
        <p className="mt-0.5 text-xs text-[#5e8488] font-mono">
          Requested by {requisition.requester_name} ·{' '}
          {new Date(requisition.created_at).toLocaleDateString()}
        </p>
      </div>
      <StatusBadge status={requisition.status} />
    </Link>
  )
}

function SectionHeading({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="mb-3 text-[10px] font-semibold uppercase tracking-[0.15em] text-[#5e8488] font-mono">
      {children}
    </h2>
  )
}

export default async function RequisitionsPage() {
  const { userId } = await auth()
  if (!userId) {
    redirect('/sign-in')
  }

  const role = await getCurrentRole()
  const approverRole = await getCurrentApproverRole()

  const { data: myRequisitions } = await supabase
    .from('requisitions')
    .select('*, requisition_approvers(*)')
    .eq('requester_id', userId)
    .order('created_at', { ascending: false })
    .returns<RequisitionWithApprovers[]>()

  let queue: RequisitionWithApprovers[] = []
  if (approverRole) {
    const { data: pendingForRole } = await supabase
      .from('requisitions')
      .select('*, requisition_approvers!inner(*)')
      .eq('status', 'pending')
      .eq('requisition_approvers.role', approverRole)
      .eq('requisition_approvers.status', 'pending')
      .order('created_at', { ascending: true })
      .returns<RequisitionWithApprovers[]>()

    // Only show requisitions where it's actually this role's turn
    // (current_tier matches the approver row's tier).
    queue = (pendingForRole ?? []).filter((requisition) => {
      const approverRow = requisition.requisition_approvers.find((a) => a.role === approverRole)
      return approverRow && approverRow.tier === requisition.current_tier
    })
  }

  const isAdmin = role === 'admin'
  let allRequisitions: RequisitionWithApprovers[] = []
  if (isAdmin) {
    const { data } = await supabase
      .from('requisitions')
      .select('*, requisition_approvers(*)')
      .order('created_at', { ascending: false })
      .returns<RequisitionWithApprovers[]>()
    allRequisitions = data ?? []
  }

  return (
    <div className="min-h-full bg-[#0a1a1f]">
      <div className="mx-auto max-w-3xl px-4 py-12">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <p className="text-[10px] uppercase tracking-[0.2em] text-[#4fd1c5] font-mono leading-none mb-1.5">
              Requisitions
            </p>
            <h1 className="text-2xl font-semibold text-[#e6f1f2]">Requisitions</h1>
            <p className="mt-1 text-sm text-[#7fa8ab]">Track requests and approvals.</p>
          </div>
          <Link
            href="/requisitions/new"
            className="rounded-lg bg-[#4fd1c5]/20 border border-[#4fd1c5]/30 px-4 py-2.5 text-sm font-medium text-[#4fd1c5] transition-colors hover:bg-[#4fd1c5]/30 font-mono"
          >
            New requisition
          </Link>
        </div>

        {approverRole && (
          <section className="mb-10">
            <SectionHeading>Awaiting your approval</SectionHeading>
            {queue.length === 0 ? (
              <p className="text-sm text-[#5e8488]">Nothing waiting on you right now.</p>
            ) : (
              <div className="space-y-2">
                {queue.map((requisition) => (
                  <RequisitionRow key={requisition.id} requisition={requisition} />
                ))}
              </div>
            )}
          </section>
        )}

        <section className="mb-10">
          <SectionHeading>Your requisitions</SectionHeading>
          {!myRequisitions || myRequisitions.length === 0 ? (
            <p className="text-sm text-[#5e8488]">You haven't made any requisitions yet.</p>
          ) : (
            <div className="space-y-2">
              {myRequisitions.map((requisition) => (
                <RequisitionRow key={requisition.id} requisition={requisition} />
              ))}
            </div>
          )}
        </section>

        {isAdmin && (
          <section>
            <SectionHeading>All requisitions</SectionHeading>
            {allRequisitions.length === 0 ? (
              <p className="text-sm text-[#5e8488]">No requisitions in the system yet.</p>
            ) : (
              <div className="space-y-2">
                {allRequisitions.map((requisition) => (
                  <RequisitionRow key={requisition.id} requisition={requisition} />
                ))}
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  )
}