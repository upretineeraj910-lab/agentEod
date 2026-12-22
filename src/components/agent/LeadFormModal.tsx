"use client";

import React, { useState, useEffect } from "react";
import { LeadRecord } from "@/types/eod";
import { CheckCircleIcon, XCircleIcon } from "@/components/Icons";

interface LeadFormModalProps {
  isOpen: boolean;
  editingLead: LeadRecord | null;
  todayDate: string;
  managerName?: string;
  onClose: () => void;
  onSaved: () => void;
}

export default function LeadFormModal({
  isOpen,
  editingLead,
  todayDate,
  managerName,
  onClose,
  onSaved,
}: LeadFormModalProps) {
  const [clientName, setClientName] = useState("");
  const [clientPhone, setClientPhone] = useState("");
  const [company, setCompany] = useState("");
  const [salary, setSalary] = useState("");
  const [requirement, setRequirement] = useState("");
  const [status, setStatus] = useState("In Discussion");
  const [isSentForLogin, setIsSentForLogin] = useState(false);
  const [bankName, setBankName] = useState("");
  const [loginAmount, setLoginAmount] = useState("");
  const [isDisbursed, setIsDisbursed] = useState(false);
  const [disbursedBank, setDisbursedBank] = useState("");
  const [disbursedAmount, setDisbursedAmount] = useState("");
  const [followUpDate, setFollowUpDate] = useState("");
  const [followUpTime, setFollowUpTime] = useState("");
  const [remarks, setRemarks] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Sync form fields when modal opens or editingLead changes
  useEffect(() => {
    if (!isOpen) return;
    setFormError(null);
    if (editingLead) {
      setClientName(editingLead.clientName);
      setClientPhone(editingLead.clientPhone);
      setCompany(editingLead.company);
      setSalary(String(editingLead.salary || ""));
      setRequirement(editingLead.requirement);
      setStatus(editingLead.status || "In Discussion");
      setIsSentForLogin(editingLead.isSentForLogin);
      setBankName(editingLead.bankName || "");
      setLoginAmount(editingLead.loginAmount ? String(editingLead.loginAmount) : "");
      setIsDisbursed(editingLead.isDisbursed);
      setDisbursedBank(editingLead.disbursedBank || "");
      setDisbursedAmount(
        editingLead.disbursedAmount ? String(editingLead.disbursedAmount) : ""
      );
      setFollowUpDate(editingLead.followUpDate || "");
      setFollowUpTime(editingLead.followUpTime || "");
      setRemarks(editingLead.remarks || "");
    } else {
      setClientName("");
      setClientPhone("");
      setCompany("");
      setSalary("");
      setRequirement("");
      setStatus("In Discussion");
      setIsSentForLogin(false);
      setBankName("");
      setLoginAmount("");
      setIsDisbursed(false);
      setDisbursedBank("");
      setDisbursedAmount("");
      setFollowUpDate("");
      setFollowUpTime("");
      setRemarks("");
    }
  }, [isOpen, editingLead]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (
      !clientName.trim() ||
      !clientPhone.trim() ||
      !company.trim() ||
      !salary ||
      !requirement.trim()
    ) {
      setFormError(
        "Please fill all mandatory fields: Name, Phone, Company, Salary, and Requirement."
      );
      return;
    }

    if (isDisbursed && !disbursedAmount) {
      setFormError("Disbursed Loan Amount is required when marked as Disbursed.");
      return;
    }

    if (isSentForLogin && !isDisbursed && (!bankName.trim() || !loginAmount)) {
      setFormError("Bank name and login amount are required when lead is sent for login.");
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        clientName: clientName.trim(),
        clientPhone: clientPhone.trim(),
        company: company.trim(),
        salary: Number(salary),
        requirement: requirement.trim(),
        followUpDate: followUpDate || null,
        followUpTime: followUpTime || null,
        isSentForLogin,
        bankName: isSentForLogin ? bankName.trim() : "",
        loginAmount: isSentForLogin ? Number(loginAmount || 0) : 0,
        isDisbursed,
        disbursedBank: isDisbursed ? (disbursedBank.trim() || bankName.trim()) : "",
        disbursedAmount: isDisbursed ? Number(disbursedAmount) : 0,
        status: isDisbursed
          ? "Disbursed"
          : isSentForLogin && status === "In Discussion"
          ? "Sent For Login"
          : status,
        remarks: remarks.trim(),
      };

      const url = editingLead
        ? `/api/agent/leads/${editingLead.id}`
        : "/api/agent/leads";
      const method = editingLead ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const resData = await res.json();
      if (!res.ok) {
        setFormError(resData.message || "Failed to save entry.");
        setSubmitting(false);
        return;
      }

      onSaved();
      onClose();
    } catch {
      setFormError("Server connection error.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/50 backdrop-blur-[1px] flex items-start sm:items-center justify-center p-3 sm:p-4">
      <div className="my-auto bg-white rounded-2xl max-w-2xl w-full p-5 sm:p-6 shadow-2xl border border-slate-200 max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between pb-3 border-b border-slate-200">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900">
              {editingLead ? "Edit Lead Record" : "Add Daily EOD Entry"}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Update customer requirement, login dispatch status, and loan disbursal details.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {managerName && (
              <span className="text-[11px] bg-slate-100 text-slate-700 border border-slate-200 font-semibold px-2.5 py-1 rounded-full">
                TL: {managerName}
              </span>
            )}
            <span className="text-[11px] bg-indigo-50 text-indigo-700 border border-indigo-200 font-bold px-2.5 py-1 rounded-full tabular-nums">
              {todayDate}
            </span>
            <button
              type="button"
              onClick={onClose}
              className="text-slate-400 hover:text-slate-700"
            >
              <XCircleIcon className="w-5 h-5" />
            </button>
          </div>
        </div>

        {formError && (
          <div className="mt-3 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
            {formError}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-3 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Client Full Name *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Rahul Sharma"
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Contact Number *
              </label>
              <input
                type="tel"
                required
                placeholder="10-digit mobile number"
                value={clientPhone}
                onChange={(e) => setClientPhone(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Employer / Company Name *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. TCS, HDFC Bank, Infosys..."
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Monthly In-Hand Salary (₹) *
              </label>
              <input
                type="number"
                required
                placeholder="e.g. 60000"
                value={salary}
                onChange={(e) => setSalary(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Loan Requirement &amp; Purpose *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Personal Loan 8 Lakhs, Home Loan Balance Transfer..."
              value={requirement}
              onChange={(e) => setRequirement(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Current Case Status *
            </label>
            <select
              value={status}
              onChange={(e) => {
                const newStatus = e.target.value;
                setStatus(newStatus);
                if (newStatus === "Sent For Login") {
                  setIsSentForLogin(true);
                } else if (newStatus === "Disbursed") {
                  setIsDisbursed(true);
                }
              }}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg font-semibold text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="In Discussion">In Discussion</option>
              <option value="Follow Up">Follow Up Scheduled</option>
              <option value="Documents Pending">Documents Pending</option>
              <option value="Sent For Login">Sent For Login (Bank Submission)</option>
              <option value="Approved">Loan Approved</option>
              <option value="Disbursed">Disbursed (Loan Sanctioned &amp; Disbursed)</option>
              <option value="Rejected">Rejected</option>
            </select>
          </div>

          {/* Sent for Login */}
          <div className="p-3.5 bg-blue-50/70 rounded-xl border border-blue-200">
            <label className="font-bold text-blue-950 flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isSentForLogin}
                onChange={(e) => {
                  setIsSentForLogin(e.target.checked);
                  if (e.target.checked && status === "In Discussion") {
                    setStatus("Sent For Login");
                  }
                }}
                className="w-4 h-4 text-blue-600 rounded"
              />
              <span>Sent for Login to Bank</span>
            </label>

            {isSentForLogin && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3 pt-3 border-t border-blue-200/70">
                <div>
                  <label className="block text-[11px] font-bold text-slate-800 mb-1">
                    Bank Name {!isDisbursed && "*"}
                  </label>
                  <input
                    type="text"
                    required={isSentForLogin && !isDisbursed}
                    placeholder="e.g. HDFC, ICICI, SBI..."
                    value={bankName}
                    onChange={(e) => setBankName(e.target.value)}
                    className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-slate-900 bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-800 mb-1">
                    Login Amount (₹) {!isDisbursed && "*"}
                  </label>
                  <input
                    type="number"
                    required={isSentForLogin && !isDisbursed}
                    placeholder="e.g. 500000"
                    value={loginAmount}
                    onChange={(e) => setLoginAmount(e.target.value)}
                    className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-slate-900 bg-white"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Disbursed */}
          <div className="p-3.5 bg-emerald-50/80 rounded-xl border border-emerald-200">
            <label className="font-bold text-emerald-950 flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isDisbursed}
                onChange={(e) => {
                  setIsDisbursed(e.target.checked);
                  if (e.target.checked) {
                    setStatus("Disbursed");
                    if (!disbursedAmount && loginAmount) setDisbursedAmount(loginAmount);
                    if (!disbursedBank && bankName) setDisbursedBank(bankName);
                  }
                }}
                className="w-4 h-4 text-emerald-600 rounded"
              />
              <span className="flex items-center gap-1.5">
                <CheckCircleIcon className="w-4 h-4 text-emerald-700" />
                Mark as Disbursed (Loan Successfully Disbursed)
              </span>
            </label>

            {isDisbursed && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3 pt-3 border-t border-emerald-200/80">
                <div>
                  <label className="block text-[11px] font-bold text-emerald-950 mb-1">
                    Disbursing Bank
                  </label>
                  <input
                    type="text"
                    placeholder="Bank Name (defaults to Login Bank)"
                    value={disbursedBank}
                    onChange={(e) => setDisbursedBank(e.target.value)}
                    className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-slate-900 bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-emerald-950 mb-1">
                    Disbursed Loan Amount (₹) *
                  </label>
                  <input
                    type="number"
                    required={isDisbursed}
                    placeholder="e.g. 500000"
                    value={disbursedAmount}
                    onChange={(e) => setDisbursedAmount(e.target.value)}
                    className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-slate-900 bg-white font-bold"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Follow-up */}
          <div className="p-3.5 bg-amber-50/60 rounded-xl border border-amber-200/80">
            <span className="font-bold text-amber-950 block mb-2">
              Follow-up Scheduling
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Date to Follow Up
                </label>
                <input
                  type="date"
                  value={followUpDate}
                  onChange={(e) => setFollowUpDate(e.target.value)}
                  className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-slate-900 bg-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Time to Follow Up
                </label>
                <input
                  type="time"
                  value={followUpTime}
                  onChange={(e) => setFollowUpTime(e.target.value)}
                  className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-slate-900 bg-white"
                />
              </div>
            </div>
          </div>

          {/* Remarks */}
          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Discussion Notes &amp; Remarks
            </label>
            <input
              type="text"
              placeholder="e.g. KYC verified, documents uploaded to portal..."
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-slate-200 rounded-lg font-semibold text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-semibold disabled:opacity-60"
            >
              {submitting ? "Saving..." : editingLead ? "Update Lead" : "Save Lead"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
