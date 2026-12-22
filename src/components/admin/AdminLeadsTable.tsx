"use client";

import React from "react";
import { LeadRecord } from "@/types/eod";
import StatusBadge from "@/components/ui/StatusBadge";
import { formatINR, normalizeBankName } from "@/lib/utils";

interface AdminLeadsTableProps {
  leads: LeadRecord[];
  loading: boolean;
  isDisbursedTab: boolean;
  copiedPhoneId: string | null;
  onCopyPhone: (leadId: string, phone: string) => void;
  onViewLead: (lead: LeadRecord) => void;
}

export default function AdminLeadsTable({
  leads,
  loading,
  isDisbursedTab,
  copiedPhoneId,
  onCopyPhone,
  onViewLead,
}: AdminLeadsTableProps) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
              <th className="py-3 px-4">Client &amp; Contact</th>
              <th className="py-3 px-4">Income &amp; Requirement</th>
              <th className="py-3 px-4">
                {isDisbursedTab ? "Disbursed Deal" : "Deal & Bank Status"}
              </th>
              <th className="py-3 px-4">Agent &amp; Manager</th>
              <th className="py-3 px-4">Timeline</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 text-xs text-slate-700">
            {loading ? (
              <tr>
                <td colSpan={6} className="py-12 text-center text-slate-500">
                  Loading leads...
                </td>
              </tr>
            ) : leads.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-12 text-center text-slate-500">
                  No leads found matching current filters.
                </td>
              </tr>
            ) : (
              leads.map((lead) => {
                const rawBank = lead.isDisbursed
                  ? lead.disbursedBank || lead.bankName
                  : lead.bankName;
                const cleanBank = normalizeBankName(rawBank);

                return (
                  <tr
                    key={lead.id}
                    className="hover:bg-slate-50/80 transition-colors"
                  >
                    {/* 1. Client & Contact */}
                    <td className="py-3.5 px-4 max-w-[200px]">
                      <div className="font-semibold text-slate-900 truncate">
                        {lead.clientName}
                      </div>
                      <button
                        type="button"
                        onClick={() => onCopyPhone(lead.id, lead.clientPhone)}
                        title="Click to copy phone number"
                        className="mt-0.5 inline-flex items-center gap-1.5 font-mono text-[11px] text-slate-600 hover:text-indigo-600 transition-colors"
                      >
                        <span>{lead.clientPhone}</span>
                        {copiedPhoneId === lead.id && (
                          <span className="text-[10px] font-sans font-semibold text-emerald-600 bg-emerald-50 px-1.5 py-0.2 rounded">
                            Copied
                          </span>
                        )}
                      </button>
                      <div
                        className="text-[11px] text-slate-500 truncate mt-0.5"
                        title={lead.company}
                      >
                        {lead.company}
                      </div>
                    </td>

                    {/* 2. Income & Requirement */}
                    <td className="py-3.5 px-4 max-w-[180px]">
                      <div className="font-semibold text-slate-900 tabular-nums">
                        {formatINR(lead.salary)}
                        <span className="text-slate-400 font-normal">/mo</span>
                      </div>
                      <div
                        className="text-[11px] text-slate-600 truncate mt-0.5"
                        title={lead.requirement}
                      >
                        {lead.requirement}
                      </div>
                    </td>

                    {/* 3. Deal & Bank Status */}
                    <td className="py-3.5 px-4">
                      {lead.isDisbursed ? (
                        <div className="flex flex-col items-start gap-1">
                          <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wide bg-emerald-50 text-emerald-700 border border-emerald-200">
                            {cleanBank !== "—" ? cleanBank : "DISBURSED"}
                          </span>
                          <span className="font-bold text-emerald-700 tabular-nums text-xs">
                            {formatINR(lead.disbursedAmount)}
                          </span>
                        </div>
                      ) : lead.isSentForLogin ? (
                        <div className="flex flex-col items-start gap-1">
                          <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wide bg-blue-50 text-blue-700 border border-blue-200">
                            {cleanBank !== "—" ? cleanBank : "LOGIN SENT"}
                          </span>
                          <span className="font-semibold text-slate-900 tabular-nums text-xs">
                            {formatINR(lead.loginAmount)}
                          </span>
                        </div>
                      ) : (
                        <StatusBadge
                          status={lead.status}
                          isDisbursed={lead.isDisbursed}
                          isSentForLogin={lead.isSentForLogin}
                        />
                      )}
                    </td>

                    {/* 4. Agent & Manager */}
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-900">
                        {lead.agentName}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        Mgr: {lead.managerName}
                      </div>
                    </td>

                    {/* 5. Timeline */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="font-medium text-slate-800 tabular-nums">
                        {lead.date}
                      </div>
                      {lead.lastUpdatedDate && lead.lastUpdatedDate !== lead.date && (
                        <span className="inline-block mt-0.5 px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200 text-[10px] font-semibold">
                          Updated {lead.lastUpdatedDate}
                        </span>
                      )}
                      {lead.followUpDate ? (
                        <span className="block mt-1 px-1.5 py-0.5 w-fit rounded bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-semibold tabular-nums">
                          FU: {lead.followUpDate}
                        </span>
                      ) : (
                        <span className="text-[11px] text-slate-400 block mt-0.5">—</span>
                      )}
                    </td>

                    {/* 6. Actions */}
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onViewLead(lead)}
                        className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 hover:border-slate-300 text-slate-700 font-semibold text-xs transition-colors"
                      >
                        View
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
