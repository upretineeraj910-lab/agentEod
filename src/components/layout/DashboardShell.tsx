"use client";

import React, { useState } from "react";
import { LockIcon, LogOutIcon, XCircleIcon } from "@/components/Icons";
import ChangePasswordModal from "@/components/auth/ChangePasswordModal";
import type { UserSession } from "@/types/eod";

export interface NavItem {
  id: string;
  label: string;
  count?: number | null;
  icon: React.ReactNode;
}

interface DashboardShellProps {
  user: UserSession;
  workspaceSubtitle: string;
  navSectionLabel?: string;
  navItems: NavItem[];
  activeTab: string;
  onTabChange: (id: string) => void;
  pageTitle: string;
  pageSubtitle?: string;
  headerActions?: React.ReactNode;
  onLogout: () => void;
  children: React.ReactNode;
}

export default function DashboardShell({
  user,
  workspaceSubtitle,
  navSectionLabel = "Workspace",
  navItems,
  activeTab,
  onTabChange,
  pageTitle,
  pageSubtitle,
  headerActions,
  onLogout,
  children,
}: DashboardShellProps) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [changePasswordOpen, setChangePasswordOpen] = useState(false);

  const roleBadgeClass =
    user.role === "admin"
      ? "bg-indigo-100 text-indigo-700"
      : user.role === "manager"
      ? "bg-blue-100 text-blue-700"
      : "bg-emerald-100 text-emerald-700";

  const avatarClass =
    user.role === "admin"
      ? "bg-indigo-100 text-indigo-700 border-indigo-200"
      : user.role === "manager"
      ? "bg-blue-100 text-blue-700 border-blue-200"
      : "bg-emerald-100 text-emerald-700 border-emerald-200";

  return (
    <div className="min-h-screen bg-slate-50 flex text-slate-900">
      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-[1px] lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Left Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 h-screen flex flex-col bg-white border-r border-slate-200 transition-all duration-200 ${
          sidebarCollapsed ? "lg:w-16" : "lg:w-60"
        } ${
          mobileMenuOpen ? "translate-x-0 w-60" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        {/* Brand Header */}
        <div className="h-14 px-3.5 border-b border-slate-200 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white font-bold text-sm shadow-xs shrink-0">
              E
            </div>
            {!sidebarCollapsed && (
              <div className="min-w-0">
                <div className="font-bold text-slate-900 text-sm tracking-tight truncate">
                  EOD Portal
                </div>
                <div className="text-[10px] text-slate-500 font-medium truncate">
                  {workspaceSubtitle}
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setSidebarCollapsed((prev) => !prev)}
            title={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="hidden lg:inline-flex items-center justify-center w-6 h-6 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition shrink-0"
          >
            <svg
              className={`w-3.5 h-3.5 transition-transform ${sidebarCollapsed ? "rotate-180" : ""}`}
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={2}
              stroke="currentColor"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
            </svg>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden p-1 rounded-md text-slate-400 hover:text-slate-700"
          >
            <XCircleIcon className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 p-2.5 space-y-1 overflow-y-auto">
          {!sidebarCollapsed && (
            <div className="px-2.5 pt-1 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              {navSectionLabel}
            </div>
          )}

          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onTabChange(item.id);
                  setMobileMenuOpen(false);
                }}
                title={
                  sidebarCollapsed
                    ? item.count !== null && item.count !== undefined
                      ? `${item.label} (${item.count})`
                      : item.label
                    : undefined
                }
                className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs font-medium transition ${
                  isActive
                    ? "bg-indigo-50 text-indigo-700 font-semibold border border-indigo-200/70"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 border border-transparent"
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className={isActive ? "text-indigo-600" : "text-slate-400"}>
                    {item.icon}
                  </span>
                  {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                </div>
                {!sidebarCollapsed && item.count !== null && item.count !== undefined && (
                  <span
                    className={`px-1.5 py-0.5 rounded-md text-[10px] font-semibold tabular-nums ${
                      isActive
                        ? "bg-indigo-100 text-indigo-700"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Bottom User Profile + Logout */}
        <div className="p-3 border-t border-slate-200 bg-slate-50/70 shrink-0">
          {!sidebarCollapsed ? (
            <div className="space-y-2.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className={`w-8 h-8 rounded-full border flex items-center justify-center font-bold text-xs shrink-0 ${avatarClass}`}
                >
                  {user.name?.charAt(0).toUpperCase() || "U"}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-semibold text-slate-900 truncate">
                      {user.name}
                    </span>
                    <span
                      className={`px-1.5 py-0.2 rounded text-[9px] font-bold uppercase ${roleBadgeClass}`}
                    >
                      {user.role}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500 truncate">{user.email}</div>
                  {user.role === "agent" && (
                    <div className="text-[10px] font-semibold text-indigo-700 truncate mt-0.5">
                      TL: {user.manager?.name || "Unassigned"}
                    </div>
                  )}
                </div>
              </div>

              <div className="space-y-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setChangePasswordOpen(true);
                  }}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-indigo-50 hover:text-indigo-700 hover:border-indigo-200 text-xs font-medium text-slate-700 transition"
                >
                  <LockIcon className="w-3.5 h-3.5" />
                  <span>Change Password</span>
                </button>
                <button
                  type="button"
                  onClick={onLogout}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200 text-xs font-medium text-slate-700 transition"
                >
                  <LogOutIcon className="w-3.5 h-3.5" />
                  <span>Logout</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-1.5">
              <button
                type="button"
                onClick={() => setChangePasswordOpen(true)}
                title="Change Password"
                aria-label="Change Password"
                className="w-full flex items-center justify-center p-2 rounded-lg border border-slate-200 bg-white hover:bg-indigo-50 hover:text-indigo-700 hover:border-indigo-200 text-slate-600 transition"
              >
                <LockIcon className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onLogout}
                title={`Logout (${user.email})`}
                aria-label="Logout"
                className="w-full flex items-center justify-center p-2 rounded-lg border border-slate-200 bg-white hover:bg-rose-50 hover:text-rose-600 text-slate-600 transition"
              >
                <LogOutIcon className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      <div
        className={`flex-1 min-w-0 flex flex-col transition-all duration-200 ${
          sidebarCollapsed ? "lg:pl-16" : "lg:pl-60"
        }`}
      >
        {/* Compact Top Page Header */}
        <header className="sticky top-0 z-20 bg-slate-50/90 backdrop-blur-md border-b border-slate-200">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="lg:hidden p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:text-slate-900"
                aria-label="Open menu"
              >
                <svg
                  className="w-4 h-4"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth={2}
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5"
                  />
                </svg>
              </button>

              <div className="min-w-0">
                <h1 className="text-sm sm:text-base font-semibold text-slate-900 tracking-tight truncate">
                  {pageTitle}
                </h1>
                {pageSubtitle && (
                  <p className="hidden sm:block text-[11px] text-slate-500 truncate">
                    {pageSubtitle}
                  </p>
                )}
              </div>
            </div>

            {headerActions && (
              <div className="flex items-center gap-2 shrink-0">{headerActions}</div>
            )}
          </div>
        </header>

        <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-4 space-y-4">
          {children}
        </main>
      </div>

      <ChangePasswordModal
        isOpen={changePasswordOpen}
        onClose={() => setChangePasswordOpen(false)}
      />
    </div>
  );
}
