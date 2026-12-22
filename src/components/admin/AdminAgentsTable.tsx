"use client";

import React from "react";
import { AgentPerformance } from "@/types/eod";
import { DownloadIcon } from "@/components/Icons";
import { formatINR } from "@/lib/utils";

export type EodComplianceFilter = "all" | "updated" | "not_updated";

interface AdminAgentsTableProps {
  agents: AgentPerformance[];
  eodStatusFilter: EodComplianceFilter;
  onEodStatusFilterChange: (filter: EodComplianceFilter) => void;
  eodCheckDate: string;
  todayDate: string;
  onCheckTodayEod: () => void;
  onDownloadComplianceExcel: () => void;
  onFilterAgent: (agentId: string) => void;
}

export default function AdminAgentsTable({
  agents,
  eodStatusFilter,
  onEodStatusFilterChange,
  eodCheckDate,
  todayDate,
  onCheckTodayEod,
  onDownloadComplianceExcel,
  onFilterAgent,
}: AdminAgentsTableProps) {
  const updatedCount = agents.filter((a) => a.leadsCount > 0).length;
  const notUpdatedCount = agents.filter((a) => a.leadsCount === 0).length;

  const filteredAgents = agents.filter((a) => {
    if (eodStatusFilter === "updated") return a.leadsCount > 0;
    if (eodStatusFilter === "not_updated") return a.leadsCount === 0;
    return true;
  });

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-bold text-slate-900">
            Individual Agent Performance &amp; Daily EOD Check
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Track daily EOD compliance (new leads or status updates) for{" "}
            <span className="font-semibold text-slate-700">{eodCheckDate}</span>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Quick Compliance Filter Pills */}
          <div className="inline-flex items-center bg-slate-100 p-0.5 rounded-lg border border-slate-200">
            <button
              type="button"
              onClick={() => onEodStatusFilterChange("all")}
              className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors ${
                eodStatusFilter === "all"
                  ? "bg-white text-slate-900 shadow-2xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              All ({agents.length})
            </button>
            <button
              type="button"
              onClick={() => onEodStatusFilterChange("updated")}
              className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors ${
                eodStatusFilter === "updated"
                  ? "bg-emerald-600 text-white shadow-2xs"
                  : "text-emerald-700 hover:bg-emerald-50"
              }`}
            >
              Updated ({updatedCount})
            </button>
            <button
              type="button"
              onClick={() => onEodStatusFilterChange("not_updated")}
              className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors ${
                eodStatusFilter === "not_updated"
                  ? "bg-red-600 text-white shadow-2xs"
                  : "text-red-700 hover:bg-red-50"
              }`}
            >
              Not Updated ({notUpdatedCount})
            </button>
          </div>

          {todayDate && (
            <button
              type="button"
              onClick={onCheckTodayEod}
              className="px-2.5 py-1.5 rounded-lg border border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 text-[11px] font-semibold transition-colors"
            >
              Check Today
            </button>
          )}

          <button
            type="button"
            onClick={onDownloadComplianceExcel}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold shadow-2xs transition-colors"
          >
            <DownloadIcon className="w-3.5 h-3.5" />
            <span>Download Excel</span>
          </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
              <th className="py-3 px-4">Agent</th>
              <th className="py-3 px-4">Manager</th>
              <th className="py-3 px-4 text-center">EOD Status</th>
              <th className="py-3 px-4 text-center">Leads / Activity</th>
              <th className="py-3 px-4 text-center">Logins</th>
              <th className="py-3 px-4 text-right">Login Volume</th>
              <th className="py-3 px-4 text-center">Disbursed</th>
              <th className="py-3 px-4 text-right">Disbursed Volume</th>
              <th className="py-3 px-4 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 text-xs text-slate-700">
            {filteredAgents.length === 0 ? (
              <tr>
                <td colSpan={9} className="py-12 text-center text-slate-500">
                  No agents match this EOD compliance filter.
                </td>
              </tr>
            ) : (
              filteredAgents.map((ag) => {
                const isUpdated = ag.leadsCount > 0;
                return (
                  <tr key={ag.agentId} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-slate-900">{ag.agentName}</span>
                        <span
                          className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase ${
                            ag.location === "Delhi"
                              ? "bg-indigo-50 text-indigo-700 border border-indigo-200"
                              : "bg-teal-50 text-teal-700 border border-teal-200"
                          }`}
                        >
                          {ag.location}
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-slate-600">{ag.managerName}</td>
                    <td className="py-3 px-4 text-center">
                      {isUpdated ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          Updated
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-50 text-red-700 border border-red-200">
                          Not Updated
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-center font-bold text-slate-900 tabular-nums">
                      {ag.leadsCount}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 font-bold text-[11px] tabular-nums">
                        {ag.loginsCount}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right font-semibold text-slate-900 tabular-nums">
                      {formatINR(ag.loginAmount)}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-bold text-[11px] tabular-nums">
                        {ag.disbursedCount}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right font-bold text-emerald-700 tabular-nums">
                      {formatINR(ag.disbursedAmount)}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => onFilterAgent(ag.agentId)}
                        className="px-2.5 py-1 rounded-lg border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 font-medium text-[11px] transition-colors"
                      >
                        Filter Leads
                      </button>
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
