// The four roles that are eligible to be chosen as approvers on a requisition.
export type ApproverRole =
  | 'admin_chemist'
  | 'admin_microbiology'
  | 'admin_manager'
  | 'admin_director'

export type RequisitionStatus = 'pending' | 'active' | 'rejected'

export type ApprovalStatus = 'pending' | 'approved' | 'rejected'

export interface Requisition {
  id: string
  requester_id: string
  requester_name: string
  requester_role: string
  item_name: string
  quantity: number
  unit: string
  notes: string | null
  status: RequisitionStatus
  current_tier: number
  created_at: string
  updated_at: string
}

export interface RequisitionApprover {
  id: string
  requisition_id: string
  role: ApproverRole
  tier: number
  status: ApprovalStatus
  acted_by: string | null
  acted_by_name: string | null
  acted_at: string | null
  comment: string | null
}

export interface RequisitionWithApprovers extends Requisition {
  requisition_approvers: RequisitionApprover[]
}

// Shape returned by the act_on_requisition Postgres function.
export type ActOnRequisitionResult = Requisition