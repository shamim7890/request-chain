import { auth } from '@clerk/nextjs/server'
import { redirect } from 'next/navigation'
import RequisitionForm from '@/components/RequisitionForm'

export default async function NewRequisitionPage() {
  const { userId } = await auth()
  if (!userId) {
    redirect('/sign-in')
  }

  return (
    <div className="min-h-full bg-[#0a1a1f]">
      <div className="mx-auto max-w-2xl px-4 py-12">
        <div className="mb-8">
          <p className="text-[10px] uppercase tracking-[0.2em] text-[#4fd1c5] font-mono leading-none mb-1.5">
            Requisitions
          </p>
          <h1 className="text-2xl font-semibold text-[#e6f1f2]">New requisition</h1>
          <p className="mt-1 text-sm text-[#7fa8ab]">
            Request an item and choose which roles need to approve it before it becomes active.
          </p>
        </div>
        <RequisitionForm />
      </div>
    </div>
  )
}