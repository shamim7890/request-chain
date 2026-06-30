export {}

// All roles known to the system
export type Roles =
  | 'admin'
  | 'store_officer'
  | 'analyst'
  | 'admin_chemist'
  | 'admin_microbiology'
  | 'admin_manager'
  | 'admin_director'

declare global {
  interface CustomJwtSessionClaims {
    metadata: {
      role?: Roles
    }
  }
}