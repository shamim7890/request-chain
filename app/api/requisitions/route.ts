import { NextRequest, NextResponse } from 'next/server'
import { auth, currentUser } from '@clerk/nextjs/server'
import { supabase } from '@/lib/supabase'
import { APPROVER_TIERS, isApproverRole } from '@/lib/hierarchy'
import { ApproverRole, Requisition } from '@/types/database'
import { getCurrentRole } from '@/utils/roles'

interface CreateRequisitionBody {
  item_name: string
  quantity: number
  unit: string
  notes: string | null
  approver_roles: string[]
}

interface CreateRequisitionResponse {
  requisition: Requisition
}

interface ErrorResponse {
  error: string
}

export async function POST(
  request: NextRequest,
): Promise<NextResponse<CreateRequisitionResponse | ErrorResponse>> {
  const { userId } = await auth()
  if (!userId) {
    return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  }

  let body: CreateRequisitionBody
  try {
    body = (await request.json()) as CreateRequisitionBody
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  const itemName = body.item_name?.trim()
  const unit = body.unit?.trim()
  const notes = body.notes?.trim() || null
  const quantity = Number(body.quantity)

  if (!itemName || !unit) {
    return NextResponse.json({ error: 'Item name and unit are required' }, { status: 400 })
  }

  if (!Number.isFinite(quantity) || quantity <= 0) {
    return NextResponse.json({ error: 'Quantity must be a positive number' }, { status: 400 })
  }

  const validRoles: ApproverRole[] = Array.isArray(body.approver_roles)
    ? body.approver_roles.filter(isApproverRole)
    : []

  if (validRoles.length === 0) {
    return NextResponse.json({ error: 'Select at least one approver role' }, { status: 400 })
  }

  const user = await currentUser()
  const requesterRole = await getCurrentRole()
  const requesterName = user
    ? `${user.firstName ?? ''} ${user.lastName ?? ''}`.trim() || user.username || userId
    : userId

  const lowestTier = Math.min(...validRoles.map((role) => APPROVER_TIERS[role]))

  const { data: requisition, error: requisitionError } = await supabase
    .from('requisitions')
    .insert({
      requester_id: userId,
      requester_name: requesterName,
      requester_role: requesterRole ?? 'unknown',
      item_name: itemName,
      quantity,
      unit,
      notes,
      status: 'pending',
      current_tier: lowestTier,
    })
    .select()
    .single<Requisition>()

  if (requisitionError || !requisition) {
    return NextResponse.json(
      { error: requisitionError?.message ?? 'Failed to create requisition' },
      { status: 500 },
    )
  }

  const approverRows = validRoles.map((role) => ({
    requisition_id: requisition.id,
    role,
    tier: APPROVER_TIERS[role],
    status: 'pending' as const,
  }))

  const { error: approversError } = await supabase
    .from('requisition_approvers')
    .insert(approverRows)

  if (approversError) {
    // Roll back the orphaned requisition so we don't leave a row with no approvers.
    await supabase.from('requisitions').delete().eq('id', requisition.id)
    return NextResponse.json({ error: approversError.message }, { status: 500 })
  }

  return NextResponse.json({ requisition }, { status: 201 })
}

interface ListRequisitionsResponse {
  requisitions: Requisition[]
}

export async function GET(): Promise<NextResponse<ListRequisitionsResponse | ErrorResponse>> {
  const { userId } = await auth()
  if (!userId) {
    return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  }

  const { data, error } = await supabase
    .from('requisitions')
    .select('*')
    .eq('requester_id', userId)
    .order('created_at', { ascending: false })
    .returns<Requisition[]>()

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ requisitions: data ?? [] })
}