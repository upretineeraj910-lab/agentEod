"use client";

import React from "react";
import { ManagerTeamSummary } from "@/types/eod";
import { formatINR } from "@/lib/utils";

interface AdminTeamsTableProps {
  teams: ManagerTeamSummary[];
  onFilterManager: (managerId: string) => void;
}

export default function AdminTeamsTable({
  teams,
  onFilterManager,
}: AdminTeamsTableProps) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-200">
        <h2 className="text-sm font-bold text-slate-900">Managers Team Overview</h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Performance breakdown by reporting Manager. Click Filter Leads to inspect a team.
        </p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
              <th className="py-3 px-4">Manager</th>
              <th className="py-3 px-4 text-center">Agents</th>
              <th className="py-3 px-4 text-center">Leads</th>
              <th className="py-3 px-4 text-center">Logins</th>
              <th className="py-3 px-4 text-right">Login Volume</th>
              <th className="py-3 px-4 text-center">Disbursed</th>
              <th className="py-3 px-4 text-right">Disbursed Volume</th>
              <th className="py-3 px-4 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 text-xs text-slate-700">
            {teams.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-12 text-center text-slate-500">
                  No manager teams found for this selection.
                </td>
              </tr>
            ) : (
              teams.map((tm) => (
                <tr key={tm.managerId} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-slate-900">{tm.managerName}</span>
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase ${
                          tm.location === "Delhi"
                            ? "bg-indigo-50 text-indigo-700 border border-indigo-200"
                            : "bg-teal-50 text-teal-700 border border-teal-200"
                        }`}
                      >
                        {tm.location}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500">{tm.managerEmail}</div>
                  </td>
                  <td className="py-3.5 px-4 text-center">
                    <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold text-[11px] tabular-nums">
                      {tm.teamCount}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-center font-bold text-slate-900 tabular-nums">
                    {tm.leadsCount}
                  </td>
                  <td className="py-3.5 px-4 text-center">
                    <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 font-bold text-[11px] tabular-nums">
                      {tm.loginsCount}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-right font-semibold text-slate-900 tabular-nums">
                    {formatINR(tm.loginAmount)}
                  </td>
                  <td className="py-3.5 px-4 text-center">
                    <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-bold text-[11px] tabular-nums">
                      {tm.disbursedCount}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-right font-bold text-emerald-700 tabular-nums">
                    {formatINR(tm.disbursedAmount)}
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => onFilterManager(tm.managerId)}
                      className="px-2.5 py-1 rounded-lg border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 font-medium text-[11px] transition-colors"
                    >
                      Filter Leads
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
