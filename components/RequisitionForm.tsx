'use client'

import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { APPROVER_ROLES, APPROVER_ROLE_LABELS, groupRolesByTier } from '@/lib/hierarchy'
import { ApproverRole, Requisition } from '@/types/database'

interface CreateRequisitionResponse {
  requisition: Requisition
}

interface ErrorResponse {
  error: string
}

export default function RequisitionForm() {
  const router = useRouter()
  const [selectedRoles, setSelectedRoles] = useState<ApproverRole[]>([])
  const [itemName, setItemName] = useState('')
  const [quantity, setQuantity] = useState('')
  const [unit, setUnit] = useState('')
  const [notes, setNotes] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const tierPreview = useMemo(() => groupRolesByTier(selectedRoles), [selectedRoles])

  function toggleRole(role: ApproverRole) {
    setSelectedRoles((prev) =>
      prev.includes(role) ? prev.filter((r) => r !== role) : [...prev, role],
    )
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)

    if (selectedRoles.length === 0) {
      setError('Select at least one approver role')
      return
    }

    setIsSubmitting(true)
    try {
      const response = await fetch('/api/requisitions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          item_name: itemName,
          quantity: Number(quantity),
          unit,
          notes: notes || null,
          approver_roles: selectedRoles,
        }),
      })

      const data = (await response.json()) as CreateRequisitionResponse | ErrorResponse

      if (!response.ok || !('requisition' in data)) {
        setError('error' in data ? data.error : 'Something went wrong')
        return
      }

      router.push(`/requisitions/${data.requisition.id}`)
    } catch {
      setError('Network error — please try again')
    } finally {
      setIsSubmitting(false)
    }
  }

  const inputClasses =
    'w-full rounded-lg border border-[#1d3a40] bg-[#10282f] px-3.5 py-2.5 text-sm text-[#e6f1f2] placeholder:text-[#5e8488] focus:border-[#4fd1c5]/50 focus:outline-none focus:ring-2 focus:ring-[#4fd1c5]/20'

  const labelClasses = 'mb-1.5 block text-sm font-medium text-[#a8c5c8]'

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor="item_name" className={labelClasses}>
            Item
          </label>
          <input
            id="item_name"
            value={itemName}
            onChange={(event) => setItemName(event.target.value)}
            type="text"
            required
            placeholder="e.g. Hydrochloric acid (HCl)"
            className={inputClasses}
          />
        </div>

        <div>
          <label htmlFor="quantity" className={labelClasses}>
            Quantity
          </label>
          <input
            id="quantity"
            value={quantity}
            onChange={(event) => setQuantity(event.target.value)}
            type="number"
            step="any"
            min="0"
            required
            placeholder="20"
            className={inputClasses}
          />
        </div>

        <div>
          <label htmlFor="unit" className={labelClasses}>
            Unit
          </label>
          <input
            id="unit"
            value={unit}
            onChange={(event) => setUnit(event.target.value)}
            type="text"
            required
            placeholder="g, mL, units…"
            className={inputClasses}
          />
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="notes" className={labelClasses}>
            Notes <span className="font-normal text-[#5e8488]">(optional)</span>
          </label>
          <textarea
            id="notes"
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            rows={3}
            placeholder="Purpose, batch reference, safety notes…"
            className={inputClasses}
          />
        </div>
      </div>

      <div>
        <p className="mb-1.5 text-sm font-medium text-[#a8c5c8]">Required approvers</p>
        <p className="mb-3 text-xs text-[#5e8488]">
          Choose any combination. The approval order below is always derived from role hierarchy — it isn't something you set manually.
        </p>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {APPROVER_ROLES.map((role) => (
            <label
              key={role}
              className={`flex cursor-pointer items-center gap-3 rounded-lg border px-3.5 py-3 text-sm transition-colors ${
                selectedRoles.includes(role)
                  ? 'border-[#4fd1c5]/40 bg-[#4fd1c5]/10 text-[#e6f1f2]'
                  : 'border-[#1d3a40] bg-[#10282f] text-[#a8c5c8] hover:border-[#2a4a4f]'
              }`}
            >
              <input
                type="checkbox"
                checked={selectedRoles.includes(role)}
                onChange={() => toggleRole(role)}
                className="h-4 w-4 rounded border-[#2a4a4f] bg-transparent text-[#4fd1c5] focus:ring-[#4fd1c5]/40"
              />
              {APPROVER_ROLE_LABELS[role]}
            </label>
          ))}
        </div>
      </div>

      {tierPreview.length > 0 && (
        <div className="rounded-lg border border-[#1d3a40] bg-[#10282f] p-4">
          <p className="mb-3 text-[10px] font-semibold uppercase tracking-[0.15em] text-[#5e8488] font-mono">
            Approval order for this requisition
          </p>
          <div className="flex flex-wrap items-center gap-2">
            {tierPreview.map((group, index) => (
              <div key={group.tier} className="flex items-center gap-2">
                <div className="rounded-md border border-[#2a4a4f] bg-[#0d2027] px-3 py-1.5 text-xs font-medium text-[#e6f1f2] font-mono">
                  {group.roles.map((role) => APPROVER_ROLE_LABELS[role]).join(' & ')}
                </div>
                {index < tierPreview.length - 1 && <span className="text-[#5e8488]">→</span>}
              </div>
            ))}
          </div>
        </div>
      )}

      {error && <p className="text-sm text-rose-400">{error}</p>}

      <button
        type="submit"
        disabled={isSubmitting}
        className="w-full rounded-lg bg-[#4fd1c5]/20 border border-[#4fd1c5]/30 py-2.5 text-sm font-medium text-[#4fd1c5] transition-colors hover:bg-[#4fd1c5]/30 disabled:opacity-40 font-mono sm:w-auto sm:px-6"
      >
        {isSubmitting ? 'Submitting…' : 'Submit requisition'}
      </button>
    </form>
  )
}