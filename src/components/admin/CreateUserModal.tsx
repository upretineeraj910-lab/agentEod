"use client";

import React, { useState } from "react";
import { ManagerOption, BranchLocation } from "@/types/eod";
import { inferManagerLocation, normalizeBranchLocation } from "@/lib/utils";
import { XCircleIcon } from "@/components/Icons";

interface CreateUserModalProps {
  isOpen: boolean;
  managers: ManagerOption[];
  onClose: () => void;
  onUserCreated: () => void;
}

export default function CreateUserModal({
  isOpen,
  managers,
  onClose,
  onUserCreated,
}: CreateUserModalProps) {
  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [newRole, setNewRole] = useState<"manager" | "agent">("agent");
  const [newManagerId, setNewManagerId] = useState("");
  const [newLocation, setNewLocation] = useState<BranchLocation>("Noida");
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (newRole === "agent" && !newManagerId) {
      setFormError("Please select a Reporting Manager for this agent.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newName,
          email: newEmail,
          password: newPassword,
          phone: newPhone,
          role: newRole,
          managerId: newRole === "agent" ? newManagerId : null,
          location: newLocation,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormError(data.message || "Failed to create account.");
        setSubmitting(false);
        return;
      }

      setNewName("");
      setNewEmail("");
      setNewPassword("");
      setNewPhone("");
      setNewManagerId("");
      setNewLocation("Noida");
      onUserCreated();
      onClose();
    } catch {
      setFormError("Failed to connect to server.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/50 backdrop-blur-[1px] flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
        <div className="flex items-center justify-between pb-3 border-b border-slate-200">
          <h2 className="text-base font-bold text-slate-900">
            Create Manager / Agent Account
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700"
          >
            <XCircleIcon className="w-5 h-5" />
          </button>
        </div>

        {formError && (
          <div className="mt-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
            {formError}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Account Role
              </label>
              <select
                value={newRole}
                onChange={(e) => setNewRole(e.target.value as "manager" | "agent")}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="agent">Agent</option>
                <option value="manager">Manager (TL)</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Branch Location
              </label>
              <select
                value={newLocation}
                onChange={(e) => setNewLocation(e.target.value as BranchLocation)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="Noida">Noida</option>
                <option value="Delhi">Delhi</option>
                <option value="Haridwar">Haridwar</option>
              </select>
            </div>
          </div>

          {newRole === "agent" && (
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Assign Reporting Manager *
              </label>
              <select
                value={newManagerId}
                onChange={(e) => {
                  const id = e.target.value;
                  setNewManagerId(id);
                  const mgr = managers.find((m) => m.id === id);
                  if (mgr) {
                    const loc = inferManagerLocation(mgr.name, mgr.location);
                    setNewLocation(normalizeBranchLocation(loc));
                  }
                }}
                required
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="">-- Select Manager --</option>
                {managers.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} ({inferManagerLocation(m.name, m.location)})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Full Name *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Ravi Singh"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Email Address *
            </label>
            <input
              type="email"
              required
              placeholder="e.g. ravi@eod.com"
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Phone
              </label>
              <input
                type="tel"
                placeholder="10-digit mobile"
                value={newPhone}
                onChange={(e) => setNewPhone(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Password *
              </label>
              <input
                type="text"
                required
                placeholder="Min 6 chars"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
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
              {submitting ? "Creating..." : "Create Account"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
