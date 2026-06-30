import { NextRequest, NextResponse } from 'next/server'
import { auth, currentUser } from '@clerk/nextjs/server'
import { supabase } from '@/lib/supabase'
import { getCurrentApproverRole } from '@/utils/roles'
import { Requisition } from '@/types/database'

interface RouteParams {
  params: Promise<{ id: string }>
}

interface ActOnRequisitionBody {
  action: 'approve' | 'reject'
  comment: string | null
}

interface ActOnRequisitionResponse {
  requisition: Requisition
}

interface ErrorResponse {
  error: string
}

export async function POST(
  request: NextRequest,
  { params }: RouteParams,
): Promise<NextResponse<ActOnRequisitionResponse | ErrorResponse>> {
  const { userId } = await auth()
  if (!userId) {
    return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  }

  const { id } = await params

  let body: ActOnRequisitionBody
  try {
    body = (await request.json()) as ActOnRequisitionBody
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  if (body.action !== 'approve' && body.action !== 'reject') {
    return NextResponse.json({ error: 'action must be "approve" or "reject"' }, { status: 400 })
  }

  const approverRole = await getCurrentApproverRole()
  if (!approverRole) {
    return NextResponse.json({ error: 'Your role is not an approver role' }, { status: 403 })
  }

  const user = await currentUser()
  const userName = user
    ? `${user.firstName ?? ''} ${user.lastName ?? ''}`.trim() || user.username || userId
    : userId

  const { data, error } = await supabase
    .rpc('act_on_requisition', {
      p_requisition_id: id,
      p_role: approverRole,
      p_user_id: userId,
      p_user_name: userName,
      p_action: body.action,
      p_comment: body.comment || null,
    })
    .single<Requisition>()

  if (error || !data) {
    // Hierarchy/eligibility violations (e.g. "not this role's turn yet")
    // are raised inside the Postgres function and surface here.
    return NextResponse.json({ error: error?.message ?? 'Action failed' }, { status: 409 })
  }

  return NextResponse.json({ requisition: data })
}