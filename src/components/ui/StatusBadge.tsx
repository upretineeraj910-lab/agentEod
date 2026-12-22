import React from "react";

interface StatusBadgeProps {
  status: string;
  isDisbursed?: boolean;
  isSentForLogin?: boolean;
}

export default function StatusBadge({
  status,
  isDisbursed = false,
  isSentForLogin = false,
}: StatusBadgeProps) {
  if (isDisbursed || status === "Disbursed") {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/80">
        Disbursed
      </span>
    );
  }
  if (isSentForLogin || status === "Sent For Login") {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold bg-blue-50 text-blue-700 border border-blue-200/80">
        Login Sent
      </span>
    );
  }
  if (status === "Approved") {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold bg-teal-50 text-teal-700 border border-teal-200/80">
        Approved
      </span>
    );
  }
  if (status === "Follow Up") {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200/80">
        Follow Up
      </span>
    );
  }
  if (status === "Documents Pending") {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold bg-orange-50 text-orange-700 border border-orange-200/80">
        Docs Pending
      </span>
    );
  }
  if (status === "Rejected") {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold bg-rose-50 text-rose-700 border border-rose-200/80">
        Rejected
      </span>
    );
  }
  return (
    <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">
      {status || "In Discussion"}
    </span>
  );
}
