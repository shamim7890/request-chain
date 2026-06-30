'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Requisition } from '@/types/database'

interface ApprovalActionsProps {
  requisitionId: string
}

interface ActOnRequisitionResponse {
  requisition: Requisition
}

interface ErrorResponse {
  error: string
}

export default function ApprovalActions({ requisitionId }: ApprovalActionsProps) {
  const [comment, setComment] = useState('')
  const [message, setMessage] = useState<string | null>(null)
  const [isError, setIsError] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const router = useRouter()

  async function handleAction(action: 'approve' | 'reject') {
    setIsSubmitting(true)
    setMessage(null)
    try {
      const response = await fetch(`/api/requisitions/${requisitionId}/act`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, comment: comment || null }),
      })

      const data = (await response.json()) as ActOnRequisitionResponse | ErrorResponse

      if (!response.ok || !('requisition' in data)) {
        setIsError(true)
        setMessage('error' in data ? data.error : 'Action failed')
        return
      }

      setIsError(false)
      setMessage(action === 'approve' ? 'Requisition approved' : 'Requisition rejected')
      router.refresh()
    } catch {
      setIsError(true)
      setMessage('Network error — please try again')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="space-y-3 rounded-lg border border-[#1d3a40] bg-[#10282f] p-4">
      <p className="text-sm font-medium text-[#e6f1f2]">It's your turn to act on this requisition</p>
      <textarea
        value={comment}
        onChange={(event) => setComment(event.target.value)}
        rows={2}
        placeholder="Add a comment (optional)"
        className="w-full rounded-lg border border-[#1d3a40] bg-[#0d2027] px-3.5 py-2.5 text-sm text-[#e6f1f2] placeholder:text-[#5e8488] focus:border-[#4fd1c5]/50 focus:outline-none focus:ring-2 focus:ring-[#4fd1c5]/20"
      />
      <div className="flex gap-3">
        <button
          type="button"
          onClick={() => handleAction('approve')}
          disabled={isSubmitting}
          className="flex-1 rounded-lg bg-[#4fd1c5]/20 border border-[#4fd1c5]/30 py-2.5 text-sm font-medium text-[#4fd1c5] transition-colors hover:bg-[#4fd1c5]/30 disabled:opacity-40 font-mono"
        >
          {isSubmitting ? 'Working…' : 'Approve'}
        </button>
        <button
          type="button"
          onClick={() => handleAction('reject')}
          disabled={isSubmitting}
          className="flex-1 rounded-lg bg-rose-500/10 border border-rose-500/30 py-2.5 text-sm font-medium text-rose-400 transition-colors hover:bg-rose-500/20 disabled:opacity-40 font-mono"
        >
          {isSubmitting ? 'Working…' : 'Reject'}
        </button>
      </div>
      {message && (
        <p className={`text-sm ${isError ? 'text-rose-400' : 'text-[#4fd1c5]'}`}>{message}</p>
      )}
    </div>
  )
}