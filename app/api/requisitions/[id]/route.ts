import { NextResponse } from 'next/server'
import { auth } from '@clerk/nextjs/server'
import { supabase } from '@/lib/supabase'
import { RequisitionWithApprovers } from '@/types/database'

interface RouteParams {
  params: Promise<{ id: string }>
}

interface GetRequisitionResponse {
  requisition: RequisitionWithApprovers
}

interface ErrorResponse {
  error: string
}

export async function GET(
  _request: Request,
  { params }: RouteParams,
): Promise<NextResponse<GetRequisitionResponse | ErrorResponse>> {
  const { userId } = await auth()
  if (!userId) {
    return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  }

  const { id } = await params

  const { data: requisition, error } = await supabase
    .from('requisitions')
    .select('*, requisition_approvers(*)')
    .eq('id', id)
    .single<RequisitionWithApprovers>()

  if (error || !requisition) {
    return NextResponse.json({ error: 'Requisition not found' }, { status: 404 })
  }

  return NextResponse.json({ requisition })
}