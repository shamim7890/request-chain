# Requisition Approval System

A requisition workflow on top of your existing Clerk RBAC setup. Any signed-in
user can request an item; the requester picks any subset of four approver
roles, and the system always enforces the approval _order_ itself based on a
fixed hierarchy — the requester never sets the order directly.

## Hierarchy

```
Tier 1 (parallel): admin_chemist, admin_microbiology
Tier 2:            admin_manager
Tier 3:            admin_director
```

Both tier-1 roles, if selected, must approve (in either order) before tier 2
opens up. A single rejection at any tier immediately and permanently sets the
requisition to `rejected` — there's no resubmission flow.

## Setup

1. **Database** — run `supabase/schema.sql` in the Supabase SQL editor. It
   creates `requisitions`, `requisition_approvers`, and the
   `act_on_requisition` Postgres function that atomically enforces every
   hierarchy rule (eligibility, turn order, tier advancement, rejection).

2. **Environment variables** (`.env.local`):

   ```
   NEXT_PUBLIC_SUPABASE_URL=...
   SUPABASE_SERVICE_ROLE_KEY=...
   ```

   Plus your existing Clerk variables. `lib/supabase.ts` uses the **service
   role key** and is only ever imported from server-side code (server
   actions, server components) — never from a `'use client'` file.

3. **Drop these files into your existing project**, replacing/merging:
   - `types/globals.d.ts` (unchanged from your original)
   - `types/database.ts` (new)
   - `lib/supabase.ts` (your uploaded file, with a comment added)
   - `lib/hierarchy.ts` (new)
   - `utils/roles.ts` — **replaces your original**, fixing the unawaited
     `checkRole()` bug from your existing `_action.ts` / `page.tsx`. Update
     every call site to `if (!(await checkRole('admin')))`.
   - `app/api/requisitions/route.ts` — `POST` creates a requisition,
     `GET` lists the signed-in user's own requisitions
   - `app/api/requisitions/[id]/route.ts` — `GET` fetches one requisition
     with its approvers
   - `app/api/requisitions/[id]/act/route.ts` — `POST { action, comment }`
     approves or rejects, as the signed-in user's approver role
   - `app/requisitions/page.tsx`, `app/requisitions/new/page.tsx`,
     `app/requisitions/[id]/page.tsx` — these are server components that
     still read directly from Supabase for the initial page render (the
     fastest path, no self-fetch round trip); only the **mutations**
     (create / approve / reject) go through the API routes above, called
     from the client components below via `fetch`
   - `components/RequisitionForm.tsx`, `components/ApprovalStepper.tsx`,
     `components/ApprovalActions.tsx`, `components/StatusBadge.tsx`

4. Install the Supabase client if you haven't already:
   ```
   npm install @supabase/supabase-js
   ```

## Why the business logic lives in Postgres, not in the route handlers

`act_on_requisition` does row locking (`for update`), the eligibility check,
the turn-order check, tier advancement, and the final `active`/`rejected`
flip — all inside one transaction. If this logic lived in
`app/api/requisitions/[id]/act/route.ts` as several separate
`.from(...).update(...)` calls instead, two approvers acting at nearly the
same moment could race each other into an inconsistent state (e.g. tier
advancing twice, or a rejected requisition still flipping to active).
Keeping it as one atomic RPC call closes that gap — the route handler stays
a thin, authenticated wrapper that just forwards `{ action, comment }` to
the database function.

## A note on the API routes

Every route under `app/api/requisitions` calls Clerk's `auth()` itself and
returns `401` if there's no session — they don't rely on `proxy.ts`
middleware protecting them, since that middleware is currently scoped to
`/admin(.*)` only. If you want route-level protection enforced centrally
too, extend the middleware matcher to cover `/api/requisitions(.*)`.

## What's intentionally NOT included

- **Clerk JWT → Supabase RLS wiring.** All writes go through the service
  role key from trusted server actions, so RLS isn't load-bearing here. If
  you want defense-in-depth (e.g. so a leaked anon key can't read other
  people's requisitions), that's a follow-up: issue a Supabase-compatible
  JWT from Clerk and write real RLS policies keyed on `auth.jwt()`.
- **Resubmission / editing after rejection.** Per your spec, rejection is
  terminal. If you later want a requester to revise and resubmit, that's a
  new `pending` row with a reference back to the rejected one, not a status
  flip on the same row.
- **Notifications** (email/Slack on "it's your turn"). Easy to bolt on as a
  call inside `actOnRequisitionAction` once you pick a provider.
