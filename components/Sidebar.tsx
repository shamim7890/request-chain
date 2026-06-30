'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Show, UserButton, useAuth } from '@clerk/nextjs';

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────

type NavItem = {
  label: string;
  href: string;
  icon: React.ReactNode;
};

type NavSection = {
  title: string;
  items: NavItem[];
};

// ─────────────────────────────────────────────────────────────────────────────
// Nav items
// ─────────────────────────────────────────────────────────────────────────────

const requisitionItems: NavItem[] = [
  {
    label: 'Requisitions',
    href: '/requisitions',
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
      </svg>
    ),
  },
  {
    label: 'New Requisition',
    href: '/requisitions/new',
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
      </svg>
    ),
  },
];

const sections: NavSection[] = [
  { title: 'Requisitions',  items: requisitionItems },
];

// Admin nav item — rendered separately, only for role === 'admin'.
// This route manages user role assignment and must stay restricted to
// that exact role, not the wider admin_* approver roles.
const adminItem: NavItem = {
  label: 'Admin',
  href: '/admin',
  icon: (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
    </svg>
  ),
};

// ─────────────────────────────────────────────────────────────────────────────
// Reusable nav link
// ─────────────────────────────────────────────────────────────────────────────

function NavLink({
  item,
  active,
  collapsed,
}: {
  item: NavItem;
  active: boolean;
  collapsed: boolean;
}) {
  return (
    <Link
      href={item.href}
      title={collapsed ? item.label : undefined}
      className={`flex items-center gap-3 px-4 py-2.5 mx-2 rounded-lg text-sm font-medium transition-colors ${
        active
          ? 'bg-[#4fd1c5]/20 text-[#4fd1c5] border border-[#4fd1c5]/30'
          : 'text-[#7fa8ab] hover:bg-[#10282f] hover:text-[#e6f1f2]'
      }`}
    >
      <span className="shrink-0">{item.icon}</span>
      {!collapsed && <span>{item.label}</span>}
    </Link>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Sidebar
// ─────────────────────────────────────────────────────────────────────────────

export default function Sidebar() {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const { sessionClaims } = useAuth();

  const role = sessionClaims?.metadata?.role;
  const isAdmin = role === 'admin';

  const isActive = (href: string): boolean => {
    if (href === '/') return pathname === '/';
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <aside
      className={`bg-[#0d2027] text-[#e6f1f2] flex flex-col transition-all duration-300 border-r border-[#1d3a40] ${
        collapsed ? 'w-16' : 'w-64'
      }`}
    >
      {/* ── Header ────────────────────────────────────────────────────── */}
      <div className="h-16 flex items-center justify-between px-4 border-b border-[#1d3a40] shrink-0">
        {!collapsed && (
          <div>
            <p className="text-[10px] uppercase tracking-[0.2em] text-[#4fd1c5] font-mono leading-none mb-0.5">
              Fisheries QC
            </p>
            <span className="text-sm font-semibold tracking-tight text-[#e6f1f2]">
              Store System
            </span>
          </div>
        )}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="p-1.5 rounded-md text-[#7fa8ab] hover:bg-[#10282f] hover:text-[#4fd1c5] transition-colors"
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className={`h-5 w-5 transition-transform duration-300 ${collapsed ? 'rotate-180' : ''}`}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M11 19l-7-7 7-7m8 14l-7-7 7-7" />
          </svg>
        </button>
      </div>

      {/* ── Nav sections ──────────────────────────────────────────────── */}
      <nav className="flex-1 py-4 overflow-y-auto space-y-1">
        {sections.map((section) => (
          <div key={section.title} className="mb-2">
            {!collapsed && (
              <p className="px-4 pt-2 pb-1 text-[10px] font-semibold text-[#5e8488] uppercase tracking-[0.15em] font-mono">
                {section.title}
              </p>
            )}
            <div className="space-y-0.5">
              {section.items.map((item) => (
                <NavLink
                  key={item.href}
                  item={item}
                  active={isActive(item.href)}
                  collapsed={collapsed}
                />
              ))}
            </div>
          </div>
        ))}

        {/* ── Admin link — only rendered for role === 'admin' ─────────── */}
        {isAdmin && (
          <div className="mb-2">
            {!collapsed && (
              <p className="px-4 pt-2 pb-1 text-[10px] font-semibold text-[#5e8488] uppercase tracking-[0.15em] font-mono">
                Administration
              </p>
            )}
            <div className="space-y-0.5">
              <Link
                href={adminItem.href}
                title={collapsed ? adminItem.label : undefined}
                className={`flex items-center gap-3 px-4 py-2.5 mx-2 rounded-lg text-sm font-medium transition-colors ${
                  isActive(adminItem.href)
                    ? 'bg-amber-400/10 text-amber-300 border border-amber-400/30'
                    : 'text-[#7fa8ab] hover:bg-[#10282f] hover:text-[#e6f1f2]'
                }`}
              >
                <span className="shrink-0">{adminItem.icon}</span>
                {!collapsed && <span>{adminItem.label}</span>}
              </Link>
            </div>
          </div>
        )}
      </nav>

      {/* ── Auth section ──────────────────────────────────────────────── */}
      <div className="shrink-0 border-t border-[#1d3a40] p-3">
        {/* Signed out */}
        <Show when="signed-out">
          {collapsed ? (
            <Link
              href="/sign-in"
              title="Sign In"
              className="flex items-center justify-center p-2 rounded-lg text-[#7fa8ab] hover:bg-[#10282f] hover:text-[#4fd1c5] transition-colors"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1" />
              </svg>
            </Link>
          ) : (
            <div className="flex flex-col gap-2">
              <Link
                href="/sign-in"
                className="flex items-center justify-center gap-2 w-full py-2 rounded-lg text-sm font-medium text-[#a8c5c8] border border-[#2a4a4f] hover:bg-[#10282f] hover:text-[#e6f1f2] transition-colors font-mono"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1" />
                </svg>
                Sign In
              </Link>
              <Link
                href="/sign-up"
                className="flex items-center justify-center gap-2 w-full py-2 rounded-lg text-sm font-medium bg-[#4fd1c5]/20 text-[#4fd1c5] border border-[#4fd1c5]/30 hover:bg-[#4fd1c5]/30 transition-colors font-mono"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
                </svg>
                Sign Up
              </Link>
            </div>
          )}
        </Show>

        {/* Signed in */}
        <Show when="signed-in">
          <div
            className={`flex items-center gap-3 px-1 ${collapsed ? 'justify-center' : ''}`}
            title={collapsed ? 'Account' : undefined}
          >
            <UserButton />
            {!collapsed && (
              <div>
                <p className="text-xs font-medium text-[#e6f1f2]">Account</p>
                <p className="text-[10px] text-[#5e8488] font-mono capitalize">
                  {role ?? 'no role'}
                </p>
              </div>
            )}
          </div>
        </Show>
      </div>
    </aside>
  );
}