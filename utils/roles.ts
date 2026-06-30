import { Roles } from '@/types/globals'
import { auth } from '@clerk/nextjs/server'
import { ApproverRole } from '@/types/database'
import { isApproverRole } from '@/lib/hierarchy'

// NOTE: the original version of this helper was never awaited at its call
// sites (`if (!checkRole('admin'))`), which made the check always pass
// since a Promise is truthy. Every caller of checkRole MUST await it:
//   if (!(await checkRole('admin'))) { ... }
export const checkRole = async (role: Roles): Promise<boolean> => {
  const { sessionClaims } = await auth()
  return sessionClaims?.metadata.role === role
}

export const getCurrentRole = async (): Promise<Roles | undefined> => {
  const { sessionClaims } = await auth()
  return sessionClaims?.metadata.role
}

export const getCurrentApproverRole = async (): Promise<ApproverRole | undefined> => {
  const role = await getCurrentRole()
  return isApproverRole(role) ? role : undefined
}