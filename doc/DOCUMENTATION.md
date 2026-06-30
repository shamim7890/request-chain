# Requisition Approval System — Documentation

A web application where any signed-in user can request an item (e.g. "20 g of
HCl") and choose which roles must approve it. Approval *order* is always
derived from a fixed role hierarchy — the requester picks **which** roles
are required, never the sequence they act in. A requisition only becomes
`active` once every required role has approved, in hierarchy order; a single
rejection at any stage is terminal.

---

## Tech stack

| Layer       | Choice                                          |
|-------------|--------------------------------------------------|
| Framework   | Next.js (App Router), TypeScript                 |
| Styling     | Tailwind CSS                                     |
| Auth & RBAC | Clerk (`publicMetadata.role` session claim)      |
| Database    | Supabase (Postgres), accessed via service role key |
| Backend API | Next.js Route Handlers (`app/api/.../route.ts`)  |

No server actions are used for mutations — every write goes through an API
route. No `any` types are used anywhere in the codebase.

---

## Roles

Defined in `types/globals.d.ts`:

```ts
type Roles =
  | 'admin'
  | 'store_officer'
  | 'analyst'
  | 'admin_chemist'
  | 'admin_microbiology'
  | 'admin_manager'
  | 'admin_director'
```

- **`admin`** — manages user role assignment via `/admin`. Not an approver
  role; gated separately and strictly.
- **`store_officer`, `analyst`** — can create requisitions, cannot approve.
- **`admin_chemist`, `admin_microbiology`, `admin_manager`,
  `admin_director`** — the four roles eligible to be selected as approvers
  on a requisition (`ApproverRole` in `types/database.ts`).

Any signed-in user, regardless of role, can create a requisition.

---

## Approval hierarchy

Defined once, centrally, in `lib/hierarchy.ts`:

```
Tier 1 (parallel): admin_chemist, admin_microbiology
Tier 2:            admin_manager
Tier 3:            admin_director
```

Rules:

- The requester selects **any subset** of the four roles, in any
  combination (1 to 4 roles).
- The **order** they're asked to approve in is always derived from the
  tier mapping above — it is never set by the requester.
- `admin_chemist` and `admin_microbiology` are peers: if both are selected,
  either can approve first, but **both** must approve before tier 2 opens.
- A rejection at any tier immediately and permanently sets the requisition
  to `rejected`. There is no resubmission flow — a rejected requisition is
  a dead end by design.

`groupRolesByTier()` takes a list of selected roles and returns them
grouped and sorted by tier, which both the creation form (live preview) and
the detail page (approval stepper) use to render the chain.

---

## Database schema (`supabase/schema.sql`)

### `requisitions`

| Column          | Notes                                              |
|-----------------|-----------------------------------------------------|
| `id`            | uuid, primary key                                  |
| `requester_id`  | Clerk user id                                      |
| `requester_name`| Display name, captured at creation time            |
| `requester_role`| Clerk role of the requester at creation time        |
| `item_name`, `quantity`, `unit`, `notes` | The request itself      |
| `status`        | `pending` \| `active` \| `rejected`                |
| `current_tier`  | The tier currently awaiting action                 |
| `created_at`, `updated_at` | Timestamps (auto-updated via trigger)  |

### `requisition_approvers`

One row per role selected by the requester at creation time.

| Column         | Notes                                               |
|----------------|------------------------------------------------------|
| `id`           | uuid, primary key                                   |
| `requisition_id` | FK → `requisitions.id`, cascade delete             |
| `role`         | One of the four `ApproverRole` values                |
| `tier`         | 1, 2, or 3 — derived server-side from `role`         |
| `status`       | `pending` \| `approved` \| `rejected`                |
| `acted_by`, `acted_by_name`, `acted_at`, `comment` | Set when the approver acts |

`unique (requisition_id, role)` prevents the same role being added twice to
one requisition.

### `act_on_requisition(...)` — the single source of truth

A Postgres function (`security definer`, runs in one transaction with row
locking via `for update`) that handles **every** approve/reject action. It:

1. Locks the requisition row and the relevant approver row.
2. Confirms the requisition is still `pending`.
3. Confirms the acting role is actually a required approver on this
   requisition, and hasn't already acted.
4. Confirms the approver's `tier` matches the requisition's
   `current_tier` — i.e. it's actually that role's turn. This is what
   stops a director from approving before an unapproved chemist.
5. On **reject**: marks the approver row rejected, flips the requisition
   to `rejected`. Terminal.
6. On **approve**: marks the approver row approved, then checks whether
   any other approver at the same tier is still pending:
   - If yes (the tier-1 peer hasn't acted yet), the requisition stays
     `pending` at the same tier.
   - If no, it looks for the next tier with pending approvers. If found,
     advances `current_tier`. If not, flips the requisition to `active`.

This logic deliberately lives in the database, not in route handler code,
specifically to avoid race conditions if two approvers act at nearly the
same moment (e.g. both tier-1 peers approving within milliseconds of each
other).

### Row Level Security

RLS is enabled on both tables, but no public policies are defined. All
reads and writes go through the Supabase **service role key**, used only
in trusted server-side code (`lib/supabase.ts`, imported exclusively by
server components, route handlers, and the schema's own RPC function).
This means RLS is currently a secondary safety net, not the primary
enforcement layer — see "Known limitations" below.

---

## API routes

All routes call Clerk's `auth()` directly and return `401` if there's no
session. They are **not** currently covered by `proxy.ts` middleware
(which is scoped to `/admin(.*)` only) — see "Known limitations."

### `POST /api/requisitions`

Creates a requisition.

**Body:**
```ts
{
  item_name: string
  quantity: number
  unit: string
  notes: string | null
  approver_roles: string[]   // filtered server-side to valid ApproverRole values
}
```

- Validates item name, unit, and a positive quantity.
- Requires at least one valid approver role.
- Inserts the `requisitions` row, then one `requisition_approvers` row per
  selected role with `tier` derived from `APPROVER_TIERS`.
- If the approver-rows insert fails, the orphaned requisition row is
  deleted (manual rollback, since this isn't wrapped in a single RPC like
  the approval path is).
- Returns `201` with `{ requisition }` on success.

### `GET /api/requisitions`

Lists the **signed-in user's own** requisitions (`requester_id` match),
newest first.

### `GET /api/requisitions/[id]`

Fetches a single requisition with its nested `requisition_approvers`.
Returns `404` if not found.

### `POST /api/requisitions/[id]/act`

Approve or reject, as the signed-in user's approver role.

**Body:** `{ action: 'approve' | 'reject', comment: string | null }`

- Resolves the caller's approver role via `getCurrentApproverRole()`. If
  their role isn't one of the four approver roles, returns `403`.
- Calls the `act_on_requisition` RPC. Any hierarchy/eligibility violation
  raised inside that function (wrong turn, already acted, not an approver,
  requisition no longer pending) surfaces here as a `409` with the
  Postgres error message.
- Returns `200` with the updated `{ requisition }` on success.

---

## Pages

| Route                  | Description |
|-------------------------|-------------|
| `/requisitions`         | Server component. Shows: an "Awaiting your approval" queue (only for users with an approver role, filtered to requisitions where it's actually their turn), "Your requisitions" (own requests), and an admin-only "All requisitions" section. Reads directly from Supabase rather than round-tripping through the API. |
| `/requisitions/new`     | Renders `RequisitionForm`. |
| `/requisitions/[id]`    | Shows item details, notes, the `ApprovalStepper`, and (if it's the signed-in user's turn) the `ApprovalActions` approve/reject panel. |
| `/profile`               | Account summary card (name, email, role label, member-since date) plus an embedded, restyled Clerk `<UserProfile />` for managing security/email settings. |
| `/admin`                 | Pre-existing user role management page (not part of this build) — manages `publicMetadata.role` per user. Restricted client-side and (once fixed) server-side to `role === 'admin'`. |

Read-heavy pages query Supabase directly as server components for the
fastest initial render; only **mutations** (create / approve / reject) go
through the API routes.

---

## Components

- **`RequisitionForm.tsx`** — client component. Item/quantity/unit/notes
  fields, a checkbox grid for the four approver roles, and a live preview
  of the derived approval order (grouped by tier) as roles are toggled.
  Submits via `fetch` to `POST /api/requisitions`.
- **`ApprovalStepper.tsx`** — renders the tiered approval chain as a
  vertical stepper, showing each tier's role(s), their current status, who
  acted and when, and any comment left.
- **`ApprovalActions.tsx`** — client component shown only to the approver
  whose turn it currently is. Comment field plus Approve/Reject buttons,
  calling `POST /api/requisitions/[id]/act`.
- **`StatusBadge.tsx`** — small pill badge for `pending` / `active` /
  `approved` / `rejected`, shared by the list, detail, and stepper views.
- **`ProfileManager.tsx`** — wraps Clerk's `<UserProfile />` with
  `appearance` overrides to match the app's dark teal theme.

---

## Visual theme

All pages and components match the existing `Sidebar.tsx` dark teal
system:

| Token              | Color      | Used for                          |
|--------------------|------------|------------------------------------|
| Page background    | `#0a1a1f`  | Page wrapper                       |
| Card background     | `#10282f`  | Cards, rows, panels                |
| Border              | `#1d3a40`  | Default borders                    |
| Border (hover)      | `#2a4a4f`  | Hover states                       |
| Primary text         | `#e6f1f2`  | Headings, primary content          |
| Secondary text       | `#7fa8ab`  | Subtext, descriptions               |
| Muted text / labels  | `#5e8488`  | Eyebrows, mono labels, timestamps  |
| Accent               | `#4fd1c5`  | Primary buttons, active states, links |

Section eyebrows use uppercase, letter-spaced, monospace text, matching the
"Fisheries QC" label style in the sidebar header. Status badges use
translucent tinted backgrounds rather than solid fills.

---

## Setup

1. **Run the schema.** Paste `supabase/schema.sql` into the Supabase SQL
   editor and execute it. This creates both tables, the trigger, the
   `act_on_requisition` function, and enables RLS.

2. **Environment variables** (`.env.local`):
   ```
   NEXT_PUBLIC_SUPABASE_URL=...
   SUPABASE_SERVICE_ROLE_KEY=...
   ```
   Plus your existing Clerk publishable/secret keys.

3. **Install dependencies:**
   ```
   npm install @supabase/supabase-js
   ```

4. Drop the project files into your existing Next.js app, preserving the
   folder structure (`app/`, `components/`, `lib/`, `types/`, `utils/`,
   `supabase/`).

5. Fix the pre-existing `checkRole()` bug in your original `utils/roles.ts`
   call sites (`_action.ts`, `page.tsx` under `/admin`) — it was never
   awaited, so `if (!checkRole('admin'))` always evaluated to `false`. The
   version shipped here fixes this; update any remaining call sites to
   `if (!(await checkRole('admin')))`.

---

## Known limitations / intentional omissions

- **RLS is not load-bearing.** All writes go through the Supabase service
  role key from trusted server-side code. RLS is enabled but has no public
  policies — it's a structural safety net, not active protection. If the
  service role key were ever exposed client-side, there's nothing in the
  database itself stopping arbitrary reads/writes. For defense-in-depth,
  issue a Supabase-compatible JWT from Clerk and write real RLS policies
  keyed on `auth.jwt()`.
- **API routes aren't covered by middleware.** `app/api/requisitions/**`
  routes check `auth()` themselves; they're not also gated by `proxy.ts`,
  which currently only matches `/admin(.*)`. Extend the matcher if you
  want centralized route protection as well.
- **No resubmission after rejection.** By design — a rejected requisition
  is terminal. Adding "revise and resubmit" would mean creating a new
  `pending` row referencing the rejected one, not reopening the same row.
- **No notifications.** Nothing currently tells an approver "it's your
  turn." Would hook into `POST /api/requisitions/[id]/act` and the create
  route once a provider (email, Slack, etc.) is chosen.
- **Create-requisition rollback is manual, not transactional.** Unlike the
  approval path (one atomic RPC), creation does two separate inserts with
  a manual delete-on-failure fallback. Acceptable for now since the only
  failure mode is the second insert failing immediately after the first
  succeeds, but worth wrapping in an RPC if this becomes a concern.
