"use client";

import React from "react";
import { LeadRecord } from "@/types/eod";
import StatusBadge from "@/components/ui/StatusBadge";
import { formatINR, normalizeBankName } from "@/lib/utils";
import { XCircleIcon } from "@/components/Icons";

interface LeadDetailDrawerProps {
  lead: LeadRecord | null;
  onClose: () => void;
}

export default function LeadDetailDrawer({ lead, onClose }: LeadDetailDrawerProps) {
  if (!lead) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]"
        onClick={onClose}
      />
      <div className="relative w-full max-w-md bg-white h-full shadow-2xl border-l border-slate-200 flex flex-col z-10">
        {/* Drawer Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Lead Record Details
            </p>
            <h3 className="text-base font-bold text-slate-900 mt-0.5">
              {lead.clientName}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
          >
            <XCircleIcon className="w-5 h-5" />
          </button>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5 text-xs">
          {/* Status Summary */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
            <div>
              <span className="text-[11px] font-semibold text-slate-500 uppercase">
                Current Status
              </span>
              <div className="mt-1">
                <StatusBadge
                  status={lead.status}
                  isDisbursed={lead.isDisbursed}
                  isSentForLogin={lead.isSentForLogin}
                />
              </div>
            </div>
            <div className="text-right">
              <span className="text-[11px] font-semibold text-slate-500 uppercase">
                Logged Date
              </span>
              <div className="font-bold text-slate-900 mt-1 tabular-nums">
                {lead.date}
              </div>
            </div>
          </div>

          {/* Client & Employment */}
          <div className="space-y-2.5">
            <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Client &amp; Income
            </h4>
            <div className="grid grid-cols-2 gap-3 p-3.5 rounded-xl border border-slate-200">
              <div>
                <span className="text-slate-500">Phone</span>
                <p className="font-mono font-semibold text-slate-900 mt-0.5">
                  {lead.clientPhone}
                </p>
              </div>
              <div>
                <span className="text-slate-500">Monthly Salary</span>
                <p className="font-bold text-slate-900 mt-0.5 tabular-nums">
                  {formatINR(lead.salary)}
                </p>
              </div>
              <div className="col-span-2">
                <span className="text-slate-500">Company</span>
                <p className="font-semibold text-slate-900 mt-0.5">
                  {lead.company}
                </p>
              </div>
              <div className="col-span-2">
                <span className="text-slate-500">Requirement</span>
                <p className="font-semibold text-slate-900 mt-0.5">
                  {lead.requirement}
                </p>
              </div>
            </div>
          </div>

          {/* Bank & Disbursement */}
          <div className="space-y-2.5">
            <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Bank &amp; Disbursement
            </h4>
            <div className="grid grid-cols-2 gap-3 p-3.5 rounded-xl border border-slate-200">
              <div>
                <span className="text-slate-500">Login Bank</span>
                <p className="font-semibold text-slate-900 mt-0.5">
                  {lead.isSentForLogin ? normalizeBankName(lead.bankName) : "—"}
                </p>
              </div>
              <div>
                <span className="text-slate-500">Login Amount</span>
                <p className="font-bold text-slate-900 mt-0.5 tabular-nums">
                  {lead.isSentForLogin ? formatINR(lead.loginAmount) : "—"}
                </p>
              </div>
              <div>
                <span className="text-slate-500">Disbursed Bank</span>
                <p className="font-semibold text-emerald-700 mt-0.5">
                  {lead.isDisbursed
                    ? normalizeBankName(lead.disbursedBank || lead.bankName)
                    : "—"}
                </p>
              </div>
              <div>
                <span className="text-slate-500">Disbursed Amount</span>
                <p className="font-bold text-emerald-700 mt-0.5 tabular-nums">
                  {lead.isDisbursed ? formatINR(lead.disbursedAmount) : "—"}
                </p>
              </div>
            </div>
          </div>

          {/* Ownership & Follow-up */}
          <div className="space-y-2.5">
            <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Team &amp; Follow-up
            </h4>
            <div className="grid grid-cols-2 gap-3 p-3.5 rounded-xl border border-slate-200">
              <div>
                <span className="text-slate-500">Agent</span>
                <p className="font-semibold text-slate-900 mt-0.5">
                  {lead.agentName}
                </p>
              </div>
              <div>
                <span className="text-slate-500">Manager (TL)</span>
                <p className="font-semibold text-slate-900 mt-0.5">
                  {lead.managerName}
                </p>
              </div>
              <div>
                <span className="text-slate-500">Follow-up Date</span>
                <p className="font-semibold text-amber-700 mt-0.5 tabular-nums">
                  {lead.followUpDate || "—"}
                </p>
              </div>
              <div>
                <span className="text-slate-500">Follow-up Time</span>
                <p className="font-semibold text-slate-900 mt-0.5">
                  {lead.followUpTime || "—"}
                </p>
              </div>
            </div>
          </div>

          {/* Remarks */}
          <div className="space-y-2">
            <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Discussion Notes &amp; Remarks
            </h4>
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-700 leading-relaxed whitespace-pre-wrap">
              {lead.remarks || "No remarks added."}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
