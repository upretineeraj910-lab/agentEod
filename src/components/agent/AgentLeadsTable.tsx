"use client";

import React from "react";
import { LeadRecord } from "@/types/eod";
import StatusBadge from "@/components/ui/StatusBadge";
import { formatINR, normalizeBankName } from "@/lib/utils";
import {
  PhoneIcon,
  CalendarIcon,
  ClockIcon,
  EditIcon,
  TrashIcon,
} from "@/components/Icons";

interface AgentLeadsTableProps {
  leads: LeadRecord[];
  loading: boolean;
  todayDate: string;
  onEdit: (lead: LeadRecord) => void;
  onDelete: (lead: LeadRecord) => void;
}

export default function AgentLeadsTable({
  leads,
  loading,
  todayDate,
  onEdit,
  onDelete,
}: AgentLeadsTableProps) {
  const displayDisbursedAmount = leads
    .filter((l) => l.isDisbursed)
    .reduce((acc, l) => acc + (l.disbursedAmount || 0), 0);
  const displayDisbursedCount = leads.filter((l) => l.isDisbursed).length;
  const displayLoginAmount = leads
    .filter((l) => l.isSentForLogin)
    .reduce((acc, l) => acc + (l.loginAmount || 0), 0);
  const displayLoginCount = leads.filter((l) => l.isSentForLogin).length;

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
              <th className="py-3 px-4">Date</th>
              <th className="py-3 px-4">Client Details</th>
              <th className="py-3 px-4">Income &amp; Requirement</th>
              <th className="py-3 px-4">Pipeline &amp; Bank</th>
              <th className="py-3 px-4">Follow-up</th>
              <th className="py-3 px-4">Remarks</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 text-xs text-slate-700">
            {loading ? (
              <tr>
                <td colSpan={7} className="py-12 text-center text-slate-500">
                  Loading leads...
                </td>
              </tr>
            ) : leads.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-12 text-center text-slate-500">
                  No leads found for this view. Click &quot;Add Daily EOD&quot; to log a lead.
                </td>
              </tr>
            ) : (
              leads.map((lead) => {
                const isUpdatedToday =
                  lead.lastUpdatedDate === todayDate && lead.date !== todayDate;
                const cleanBank = normalizeBankName(
                  lead.isDisbursed
                    ? lead.disbursedBank || lead.bankName
                    : lead.bankName
                );

                return (
                  <tr key={lead.id} className="hover:bg-slate-50/80 transition-colors">
                    {/* 1. Date */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="font-semibold text-slate-900 tabular-nums">
                        {lead.date}
                      </div>
                      {lead.isToday && (
                        <span className="inline-block mt-0.5 text-[10px] font-bold text-emerald-600">
                          ● Today
                        </span>
                      )}
                      {!lead.isToday && lead.lastUpdatedDate && lead.lastUpdatedDate !== lead.date && (
                        <span className="inline-block mt-0.5 px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200 text-[10px] font-semibold">
                          {isUpdatedToday ? "Updated Today" : `Updated ${lead.lastUpdatedDate}`}
                        </span>
                      )}
                    </td>

                    {/* 2. Client Details */}
                    <td className="py-3.5 px-4 max-w-[190px]">
                      <div className="font-semibold text-slate-900 truncate">
                        {lead.clientName}
                      </div>
                      <div className="text-[11px] font-mono text-slate-500 flex items-center gap-1 mt-0.5">
                        <PhoneIcon className="w-3 h-3 text-slate-400 shrink-0" />
                        <span>{lead.clientPhone}</span>
                      </div>
                      <div className="text-[11px] text-slate-500 truncate mt-0.5">
                        {lead.company}
                      </div>
                    </td>

                    {/* 3. Income & Requirement */}
                    <td className="py-3.5 px-4 max-w-[190px]">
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

                    {/* 4. Pipeline & Bank */}
                    <td className="py-3.5 px-4">
                      {lead.isDisbursed ? (
                        <div className="flex flex-col items-start gap-1">
                          <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold uppercase bg-emerald-50 text-emerald-700 border border-emerald-200">
                            {cleanBank !== "—" ? cleanBank : "DISBURSED"}
                          </span>
                          <span className="font-bold text-emerald-700 tabular-nums">
                            {formatINR(lead.disbursedAmount)}
                          </span>
                        </div>
                      ) : lead.isSentForLogin ? (
                        <div className="flex flex-col items-start gap-1">
                          <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold uppercase bg-blue-50 text-blue-700 border border-blue-200">
                            {cleanBank !== "—" ? cleanBank : "LOGIN SENT"}
                          </span>
                          <span className="font-semibold text-slate-900 tabular-nums">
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

                    {/* 5. Follow-up */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {lead.followUpDate ? (
                        <div>
                          <div className="font-semibold text-amber-700 flex items-center gap-1 tabular-nums">
                            <CalendarIcon className="w-3.5 h-3.5" />
                            <span>{lead.followUpDate}</span>
                          </div>
                          {lead.followUpTime && (
                            <div className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                              <ClockIcon className="w-3 h-3" />
                              <span>{lead.followUpTime}</span>
                            </div>
                          )}
                        </div>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>

                    {/* 6. Remarks */}
                    <td
                      className="py-3.5 px-4 text-slate-600 max-w-[180px] truncate"
                      title={lead.remarks}
                    >
                      {lead.remarks || "—"}
                    </td>

                    {/* 7. Actions */}
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => onEdit(lead)}
                          title="Edit Lead"
                          className="p-1.5 text-indigo-600 hover:text-indigo-800 hover:bg-indigo-50 rounded-lg transition-colors"
                        >
                          <EditIcon className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDelete(lead)}
                          title="Delete Lead"
                          className="p-1.5 text-red-600 hover:text-red-800 hover:bg-red-50 rounded-lg transition-colors"
                        >
                          <TrashIcon className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
          {leads.length > 0 && (
            <tfoot className="bg-slate-50 border-t border-slate-200 text-xs font-semibold text-slate-900">
              <tr>
                <td colSpan={3} className="py-2.5 px-4 text-slate-600 text-[11px]">
                  Total ({leads.length} {leads.length === 1 ? "Lead" : "Leads"})
                </td>
                <td colSpan={4} className="py-2.5 px-4 text-right tabular-nums">
                  <span className="text-emerald-700 font-bold">
                    Disbursed: {formatINR(displayDisbursedAmount)} ({displayDisbursedCount})
                  </span>
                  <span className="mx-2 text-slate-300">|</span>
                  <span className="text-slate-700">
                    Login: {formatINR(displayLoginAmount)} ({displayLoginCount})
                  </span>
                </td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </div>
  );
}
