"use client";

import React from "react";
import { UserItem, BranchLocation } from "@/types/eod";
import { ShieldIcon } from "@/components/Icons";

interface AdminUsersTableProps {
  users: UserItem[];
  loading: boolean;
  onToggleUserStatus: (userId: string, currentStatus: boolean) => void;
  onToggleUserLocation: (userId: string, currentLocation: BranchLocation) => void;
}

export default function AdminUsersTable({
  users,
  loading,
  onToggleUserStatus,
  onToggleUserLocation,
}: AdminUsersTableProps) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
        <div>
          <h2 className="text-sm font-bold text-slate-900">User Directory &amp; Credentials</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Click location badge to switch Delhi / Noida, or toggle Active/Suspended status.
          </p>
        </div>
        <span className="text-xs font-semibold text-slate-500 bg-slate-100 px-2.5 py-1 rounded-full tabular-nums">
          {users.length} Users
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
              <th className="py-3 px-4">User</th>
              <th className="py-3 px-4">Role &amp; Branch</th>
              <th className="py-3 px-4">Reporting To</th>
              <th className="py-3 px-4">Raw Password</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 text-xs text-slate-700">
            {loading ? (
              <tr>
                <td colSpan={6} className="py-12 text-center text-slate-500">
                  Loading users...
                </td>
              </tr>
            ) : users.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-12 text-center text-slate-500">
                  No users found.
                </td>
              </tr>
            ) : (
              users.map((u) => {
                const loc: BranchLocation = u.location === "Delhi" ? "Delhi" : "Noida";
                return (
                  <tr key={u.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900">{u.name}</div>
                      <div className="text-[11px] text-slate-500">{u.email}</div>
                      {u.phone && (
                        <div className="text-[11px] font-mono text-slate-400">{u.phone}</div>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${
                            u.role === "admin"
                              ? "bg-purple-50 text-purple-700 border border-purple-200"
                              : u.role === "manager"
                              ? "bg-indigo-50 text-indigo-700 border border-indigo-200"
                              : "bg-slate-100 text-slate-700 border border-slate-200"
                          }`}
                        >
                          {u.role === "admin" && <ShieldIcon className="w-3 h-3" />}
                          {u.role}
                        </span>
                        {u.role !== "admin" && (
                          <button
                            type="button"
                            onClick={() => onToggleUserLocation(u.id, loc)}
                            title="Click to toggle Delhi / Noida"
                            className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase cursor-pointer transition-colors ${
                              loc === "Delhi"
                                ? "bg-indigo-50 text-indigo-700 border border-indigo-200 hover:bg-indigo-100"
                                : "bg-teal-50 text-teal-700 border border-teal-200 hover:bg-teal-100"
                            }`}
                          >
                            {loc}
                          </button>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-slate-600">
                      {u.manager ? u.manager.name : <span className="text-slate-400">—</span>}
                    </td>
                    <td className="py-3 px-4">
                      {u.password ? (
                        <button
                          type="button"
                          onClick={() => navigator.clipboard?.writeText(u.password || "")}
                          title="Click to copy password"
                          className="font-mono text-[11px] bg-slate-100 hover:bg-slate-200 text-slate-800 px-2 py-0.5 rounded border border-slate-200 transition-colors"
                        >
                          {u.password}
                        </button>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                          u.isActive
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : "bg-red-50 text-red-700 border border-red-200"
                        }`}
                      >
                        {u.isActive ? "Active" : "Suspended"}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      {u.role !== "admin" ? (
                        <button
                          type="button"
                          onClick={() => onToggleUserStatus(u.id, u.isActive)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors ${
                            u.isActive
                              ? "border-red-200 text-red-700 hover:bg-red-50"
                              : "border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                          }`}
                        >
                          {u.isActive ? "Suspend" : "Activate"}
                        </button>
                      ) : (
                        <span className="text-[11px] text-slate-400">Protected</span>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
