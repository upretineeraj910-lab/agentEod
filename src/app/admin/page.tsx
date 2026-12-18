"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  UsersIcon,
  PhoneIcon,
  BuildingIcon,
  CalendarIcon,
  CheckCircleIcon,
  XCircleIcon,
  PlusIcon,
  SearchIcon,
  DownloadIcon,
  ShieldIcon,
  BriefcaseIcon,
  LogOutIcon,
  BarChartIcon,
} from "@/components/Icons";
import {
  formatINR,
  exportToCSV,
  getCurrentMonthRange,
  normalizeBankName,
} from "@/lib/utils";

interface ManagerTeamSummary {
  managerId: string;
  managerName: string;
  managerEmail: string;
  location?: string;
  teamCount: number;
  leadsCount: number;
  loginsCount: number;
  loginAmount: number;
  disbursedCount: number;
  disbursedAmount: number;
}

interface AgentPerformance {
  agentId: string;
  agentName: string;
  agentEmail?: string;
  agentPhone?: string;
  managerName: string;
  location?: string;
  leadsCount: number;
  loginsCount: number;
  loginAmount: number;
  disbursedCount: number;
  disbursedAmount: number;
}

interface LeadRecord {
  id: string;
  date: string;
  clientName: string;
  clientPhone: string;
  company: string;
  salary: number;
  requirement: string;
  followUpDate: string | null;
  followUpTime: string | null;
  isSentForLogin: boolean;
  bankName: string;
  loginAmount: number;
  isDisbursed: boolean;
  disbursedBank: string;
  disbursedAmount: number;
  disbursedDate: string | null;
  status: string;
  remarks: string;
  agentName: string;
  managerName: string;
}

interface UserItem {
  id: string;
  name: string;
  email: string;
  password?: string;
  phone: string;
  location?: string;
  role: "admin" | "manager" | "agent";
  isActive: boolean;
  manager?: {
    id: string;
    name: string;
    email: string;
    location?: string;
  } | null;
  createdAt: string;
}

interface UserSession {
  userId: string;
  name: string;
  email: string;
  role: "admin" | "manager" | "agent";
}

type AdminTab = "leads" | "disbursed" | "teams" | "agents" | "users";

export default function AdminPage() {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<UserSession | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  // Navigation & Shell State
  const [activeTab, setActiveTab] = useState<AdminTab>("leads");
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);

  // Slide-over Lead Detail Drawer & Copy feedback
  const [drawerLead, setDrawerLead] = useState<LeadRecord | null>(null);
  const [copiedPhoneId, setCopiedPhoneId] = useState<string | null>(null);

  // Filter States (defaults to current calendar month until manual filter/search)
  const [defaultMonthRange, setDefaultMonthRange] = useState<{ start: string; end: string }>({
    start: "",
    end: "",
  });
  const [startDate, setStartDate] = useState<string>("");
  const [endDate, setEndDate] = useState<string>("");
  const [isManualDateFilter, setIsManualDateFilter] = useState<boolean>(false);
  const [selectedLocation, setSelectedLocation] = useState<"" | "Delhi" | "Noida">("");
  const [selectedManagerId, setSelectedManagerId] = useState<string>("");
  const [selectedAgentId, setSelectedAgentId] = useState<string>("");
  const [agentUpdateFilter, setAgentUpdateFilter] = useState<"all" | "updated" | "not_updated">("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [debouncedSearch, setDebouncedSearch] = useState<string>("");
  const [refreshTrigger, setRefreshTrigger] = useState<number>(0);
  const [userRefreshTrigger, setUserRefreshTrigger] = useState<number>(0);

  // Data States
  const [leads, setLeads] = useState<LeadRecord[]>([]);
  const [managerTeams, setManagerTeams] = useState<ManagerTeamSummary[]>([]);
  const [agentPerformance, setAgentPerformance] = useState<AgentPerformance[]>([]);
  const [usersList, setUsersList] = useState<UserItem[]>([]);
  const [availableManagers, setAvailableManagers] = useState<
    { id: string; name: string; email: string; location?: string }[]
  >([]);
  const [todayDate, setTodayDate] = useState<string>("");
  const [summary, setSummary] = useState({
    totalLeads: 0,
    totalLogins: 0,
    totalLoginAmount: 0,
    totalDisbursed: 0,
    totalDisbursedAmount: 0,
    todayFollowUps: 0,
    totalManagers: 0,
    totalAgents: 0,
  });

  // User Creation Modal State
  const [isUserModalOpen, setIsUserModalOpen] = useState<boolean>(false);
  const [modalRole, setModalRole] = useState<"manager" | "agent">("agent");
  const [modalName, setModalName] = useState<string>("");
  const [modalEmail, setModalEmail] = useState<string>("");
  const [modalPhone, setModalPhone] = useState<string>("");
  const [modalPassword, setModalPassword] = useState<string>("");
  const [modalManagerId, setModalManagerId] = useState<string>("");
  const [modalLocation, setModalLocation] = useState<"Delhi" | "Noida">("Noida");
  const [modalError, setModalError] = useState<string | null>(null);
  const [creatingUser, setCreatingUser] = useState<boolean>(false);

  // Auth Verification
  useEffect(() => {
    async function checkAuth() {
      try {
        const res = await fetch("/api/auth/me");
        if (!res.ok) {
          router.push("/login");
          return;
        }
        const data = await res.json();
        if (data.user?.role !== "admin") {
          if (data.user?.role === "manager") router.push("/manager");
          else if (data.user?.role === "agent") router.push("/agent");
          else router.push("/login");
          return;
        }
        const range = getCurrentMonthRange();
        setDefaultMonthRange(range);
        setStartDate(range.start);
        setEndDate(range.end);
        setCurrentUser(data.user);
      } catch (err) {
        console.error(err);
        router.push("/login");
      }
    }
    checkAuth();
  }, [router]);

  // Debounce search input (300ms) so typing never spams the API
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Fetch Managers & User Directory only on mount or user mutations
  useEffect(() => {
    if (!currentUser) return;
    const controller = new AbortController();

    async function loadDirectory() {
      try {
        const [mgrRes, usersRes] = await Promise.all([
          fetch("/api/admin/managers", { signal: controller.signal }),
          fetch("/api/admin/users", { signal: controller.signal }),
        ]);

        if (mgrRes.ok) {
          const mgrData = await mgrRes.json();
          setAvailableManagers(mgrData.managers || []);
        }

        if (usersRes.ok) {
          const uData = await usersRes.json();
          setUsersList(uData.users || []);
        }
      } catch (err: unknown) {
        if ((err as { name?: string })?.name !== "AbortError") {
          console.error(err);
        }
      }
    }

    loadDirectory();
    return () => controller.abort();
  }, [currentUser, userRefreshTrigger]);

  // Fetch Reports only when filters change (not on tab switches!)
  useEffect(() => {
    if (!currentUser) return;
    const controller = new AbortController();

    async function loadReports() {
      try {
        const params = new URLSearchParams();
        const isSearchingAll = Boolean(debouncedSearch) && !isManualDateFilter;

        if (!isSearchingAll) {
          if (startDate) params.append("startDate", startDate);
          if (endDate) params.append("endDate", endDate);
        }
        if (selectedLocation) params.append("location", selectedLocation);
        if (selectedManagerId) params.append("managerId", selectedManagerId);
        if (selectedAgentId) params.append("agentId", selectedAgentId);
        if (debouncedSearch) params.append("search", debouncedSearch);

        const repRes = await fetch(`/api/admin/reports?${params.toString()}`, {
          signal: controller.signal,
        });
        if (repRes.ok) {
          const repData = await repRes.json();
          setLeads(repData.leads || []);
          setManagerTeams(repData.managerTeams || []);
          setAgentPerformance(repData.agentPerformance || []);
          if (repData.today) setTodayDate(repData.today);
          if (repData.summary) setSummary(repData.summary);
        }
      } catch (err: unknown) {
        if ((err as { name?: string })?.name !== "AbortError") {
          console.error(err);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadReports();

    return () => {
      controller.abort();
    };
  }, [
    currentUser,
    startDate,
    endDate,
    isManualDateFilter,
    selectedLocation,
    selectedManagerId,
    selectedAgentId,
    debouncedSearch,
    refreshTrigger,
  ]);

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch (e) {
      console.error(e);
    }
    router.push("/login");
  };

  const applyPresetRange = (preset: "today" | "7days" | "month" | "all") => {
    const today = todayDate || new Date().toISOString().split("T")[0];
    if (preset === "today") {
      setIsManualDateFilter(true);
      setStartDate(today);
      setEndDate(today);
    } else if (preset === "7days") {
      setIsManualDateFilter(true);
      const d = new Date();
      d.setDate(d.getDate() - 7);
      setStartDate(d.toISOString().split("T")[0]);
      setEndDate(today);
    } else if (preset === "month") {
      setIsManualDateFilter(false);
      const { start, end } = getCurrentMonthRange();
      setStartDate(start);
      setEndDate(end);
    } else if (preset === "all") {
      setIsManualDateFilter(true);
      setStartDate("");
      setEndDate("");
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setRefreshTrigger((prev) => prev + 1);
  };

  const handleCopyPhone = (leadId: string, phone: string) => {
    if (!phone) return;
    navigator.clipboard?.writeText(phone);
    setCopiedPhoneId(leadId);
    setTimeout(() => {
      setCopiedPhoneId((prev) => (prev === leadId ? null : prev));
    }, 1500);
  };

  const handleExportAgents = () => {
    const rangeLabel =
      startDate && endDate ? `${startDate}_to_${endDate}` : startDate || todayDate || "all";
    const statusLabel =
      agentUpdateFilter === "updated"
        ? "updated"
        : agentUpdateFilter === "not_updated"
        ? "not-updated"
        : "all-agents";

    const exportData = filteredAgents.map((ag) => ({
      "Agent Name": ag.agentName,
      Email: ag.agentEmail || "",
      Phone: ag.agentPhone || "",
      Location: ag.location || "Noida",
      "Reporting Manager": ag.managerName,
      "EOD Status": ag.leadsCount > 0 ? "Updated" : "Not Updated",
      "Total Leads": ag.leadsCount,
      "Logins Sent": ag.loginsCount,
      "Login Volume (INR)": ag.loginAmount,
      "Disbursed Cases": ag.disbursedCount,
      "Disbursed Volume (INR)": ag.disbursedAmount,
      "Date Range": startDate && endDate ? `${startDate} to ${endDate}` : startDate || "All Dates",
    }));

    exportToCSV(exportData, `eod-compliance-${statusLabel}-${rangeLabel}.csv`);
  };

  const handleExport = () => {
    if (activeTab === "agents") {
      handleExportAgents();
      return;
    }

    const rangeLabel =
      startDate && endDate ? `${startDate}_to_${endDate}` : startDate || todayDate || "all";

    if (activeTab === "teams") {
      const teamData = managerTeams.map((m) => ({
        "Manager Name": m.managerName,
        Email: m.managerEmail,
        Location: m.location || "Noida",
        "Team Agents": m.teamCount,
        "Total Leads": m.leadsCount,
        "Logins Sent": m.loginsCount,
        "Login Volume (INR)": m.loginAmount,
        "Disbursed Cases": m.disbursedCount,
        "Disbursed Volume (INR)": m.disbursedAmount,
      }));
      exportToCSV(teamData, `manager-teams-report-${rangeLabel}.csv`);
      return;
    }

    const exportData = displayedLeads.map((l) => ({
      Date: l.date,
      "Manager Name": l.managerName,
      "Agent Name": l.agentName,
      "Client Name": l.clientName,
      "Client Phone": l.clientPhone,
      Company: l.company,
      Salary: l.salary,
      Requirement: l.requirement,
      "Follow-up Date": l.followUpDate || "None",
      "Follow-up Time": l.followUpTime || "None",
      "Sent For Login": l.isSentForLogin ? "YES" : "NO",
      "Bank Name": l.bankName || "",
      "Login Amount": l.loginAmount || 0,
      "Is Disbursed": l.isDisbursed ? "YES" : "NO",
      "Disbursed Bank": l.disbursedBank || "",
      "Disbursed Amount": l.disbursedAmount || 0,
      Status: l.status,
      Remarks: l.remarks || "",
    }));

    exportToCSV(exportData, `admin-eod-report-${rangeLabel}.csv`);
  };

  const openCreateUserModal = () => {
    setModalRole("agent");
    setModalName("");
    setModalEmail("");
    setModalPhone("");
    setModalPassword("");
    const firstMgr = availableManagers[0];
    setModalManagerId(firstMgr ? firstMgr.id : "");
    setModalLocation(firstMgr?.location === "Delhi" ? "Delhi" : "Noida");
    setModalError(null);
    setIsUserModalOpen(true);
  };

  const handleCreateUserSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError(null);

    if (!modalName.trim() || !modalEmail.trim() || !modalPassword.trim() || !modalRole) {
      setModalError("Please complete all required fields.");
      return;
    }

    if (modalRole === "agent" && !modalManagerId) {
      setModalError("Please select a reporting Manager for this Agent.");
      return;
    }

    setCreatingUser(true);
    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: modalName.trim(),
          email: modalEmail.trim(),
          phone: modalPhone.trim(),
          password: modalPassword.trim(),
          role: modalRole,
          location: modalLocation,
          managerId: modalRole === "agent" ? modalManagerId : null,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setModalError(data.message || "Failed to create user.");
        setCreatingUser(false);
        return;
      }

      setIsUserModalOpen(false);
      setUserRefreshTrigger((prev) => prev + 1);
      setRefreshTrigger((prev) => prev + 1);
      alert(`${modalRole.toUpperCase()} account created successfully.`);
    } catch (err) {
      console.error(err);
      setModalError("Server connection error.");
    } finally {
      setCreatingUser(false);
    }
  };

  const handleToggleUserLocation = async (user: UserItem) => {
    const nextLocation = user.location === "Delhi" ? "Noida" : "Delhi";
    try {
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: user.id, location: nextLocation }),
      });
      if (res.ok) {
        setUserRefreshTrigger((prev) => prev + 1);
        setRefreshTrigger((prev) => prev + 1);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleToggleUserStatus = async (user: UserItem) => {
    try {
      const res = await fetch(`/api/admin/users/${user.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !user.isActive }),
      });
      if (res.ok) {
        setUserRefreshTrigger((prev) => prev + 1);
        setRefreshTrigger((prev) => prev + 1);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const getStatusBadge = (status: string, isDisbursed: boolean, isSentForLogin: boolean) => {
    if (isDisbursed || status === "Disbursed") {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/80">
          Disbursed
        </span>
      );
    }
    if (isSentForLogin || status === "Sent For Login") {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-blue-50 text-blue-700 border border-blue-200/80">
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
  };

  const displayedLeads =
    activeTab === "disbursed"
      ? leads.filter((l) => l.isDisbursed || l.status === "Disbursed")
      : leads;

  const updatedAgentsCount = agentPerformance.filter((ag) => ag.leadsCount > 0).length;
  const notUpdatedAgentsCount = agentPerformance.filter((ag) => ag.leadsCount === 0).length;
  const filteredAgents = agentPerformance.filter((ag) => {
    if (agentUpdateFilter === "updated" && ag.leadsCount === 0) return false;
    if (agentUpdateFilter === "not_updated" && ag.leadsCount > 0) return false;
    if (debouncedSearch) {
      const q = debouncedSearch.toLowerCase();
      return (
        ag.agentName.toLowerCase().includes(q) ||
        ag.managerName.toLowerCase().includes(q) ||
        (ag.agentEmail || "").toLowerCase().includes(q) ||
        (ag.agentPhone || "").toLowerCase().includes(q)
      );
    }
    return true;
  });

  const isCurrentMonthActive =
    Boolean(defaultMonthRange.start) &&
    startDate === defaultMonthRange.start &&
    endDate === defaultMonthRange.end;
  const isSearchingAllByDefault = Boolean(searchQuery.trim()) && !isManualDateFilter;

  const conversionRate =
    summary.totalLoginAmount > 0
      ? ((summary.totalDisbursedAmount / summary.totalLoginAmount) * 100).toFixed(1)
      : summary.totalLeads > 0
      ? ((summary.totalDisbursed / summary.totalLeads) * 100).toFixed(1)
      : "0.0";

  const navItems: Array<{
    id: AdminTab;
    label: string;
    count: number;
    icon: React.ReactNode;
  }> = [
    {
      id: "leads",
      label: "All Leads",
      count: summary.totalLeads,
      icon: <BarChartIcon className="w-4 h-4 shrink-0" />,
    },
    {
      id: "disbursed",
      label: "Disbursals",
      count: summary.totalDisbursed,
      icon: <CheckCircleIcon className="w-4 h-4 shrink-0" />,
    },
    {
      id: "teams",
      label: "Managers Teams",
      count: managerTeams.length,
      icon: <BriefcaseIcon className="w-4 h-4 shrink-0" />,
    },
    {
      id: "agents",
      label: "Individual Agents",
      count: agentPerformance.length,
      icon: <UsersIcon className="w-4 h-4 shrink-0" />,
    },
    {
      id: "users",
      label: "User Directory",
      count: usersList.length,
      icon: <ShieldIcon className="w-4 h-4 shrink-0" />,
    },
  ];

  if (!currentUser) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-slate-500 font-medium text-sm">Loading Administration Portal...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex text-slate-900">
      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-[1px] lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Left Sidebar Shell */}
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
                  Daily Tracking & Follow-up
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
              Workspace
            </div>
          )}

          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setMobileMenuOpen(false);
                }}
                title={sidebarCollapsed ? `${item.label} (${item.count})` : undefined}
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
                {!sidebarCollapsed && (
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

        {/* Bottom Super Admin Profile + Logout */}
        <div className="p-3 border-t border-slate-200 bg-slate-50/70 shrink-0">
          {!sidebarCollapsed ? (
            <div className="space-y-2.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-700 border border-indigo-200 flex items-center justify-center font-bold text-xs shrink-0">
                  {currentUser.name?.charAt(0).toUpperCase() || "A"}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-semibold text-slate-900 truncate">
                      {currentUser.name}
                    </span>
                    <span className="px-1.5 py-0.2 rounded text-[9px] font-bold uppercase bg-indigo-100 text-indigo-700">
                      Admin
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500 truncate">{currentUser.email}</div>
                </div>
              </div>

              <button
                type="button"
                onClick={handleLogout}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200 text-xs font-medium text-slate-700 transition"
              >
                <LogOutIcon className="w-3.5 h-3.5" />
                <span>Logout</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleLogout}
              title={`Logout (${currentUser.email})`}
              className="w-full flex items-center justify-center p-2 rounded-lg border border-slate-200 bg-white hover:bg-rose-50 hover:text-rose-600 text-slate-600 transition"
            >
              <LogOutIcon className="w-4 h-4" />
            </button>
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
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
                </svg>
              </button>

              <div className="min-w-0">
                <h1 className="text-sm sm:text-base font-semibold text-slate-900 tracking-tight truncate">
                  Executive Administration &amp; Operations
                </h1>
                <p className="hidden sm:block text-[11px] text-slate-500 truncate">
                  {isSearchingAllByDefault
                    ? `Global search across all dates for "${searchQuery.trim()}"`
                    : startDate && endDate
                    ? `${isCurrentMonthActive ? "Current Calendar Month" : "Date Range"}: ${startDate} to ${endDate}`
                    : "All Historical Records"}
                  {selectedLocation ? ` • ${selectedLocation} Branch` : ""}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleExport}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 rounded-lg font-medium text-xs shadow-2xs transition"
              >
                <DownloadIcon className="w-3.5 h-3.5 text-slate-500" />
                <span className="hidden sm:inline">Export CSV</span>
              </button>

              <button
                type="button"
                onClick={openCreateUserModal}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-medium text-xs shadow-2xs transition"
              >
                <PlusIcon className="w-3.5 h-3.5" />
                <span>Create User Account</span>
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-4 space-y-4">
          {/* 5-Card KPI Summary Strip */}
          <section className="grid grid-cols-2 lg:grid-cols-5 gap-3">
            <div className="bg-white p-3.5 rounded-xl border border-slate-200">
              <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
                Total Leads Logged
              </span>
              <p className="text-xl sm:text-2xl font-bold text-slate-900 mt-1 tabular-nums">
                {summary.totalLeads}
              </p>
              <span className="text-[11px] text-slate-500 mt-0.5 block">
                {summary.totalManagers} Managers &bull; {summary.totalAgents} Agents
              </span>
            </div>

            <div className="bg-white p-3.5 rounded-xl border border-slate-200">
              <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
                Files Sent for Login
              </span>
              <p className="text-xl sm:text-2xl font-bold text-slate-900 mt-1 tabular-nums">
                {summary.totalLogins}
              </p>
              <span className="text-[11px] text-slate-500 mt-0.5 block">
                Dispatched across partner banks
              </span>
            </div>

            <div className="bg-white p-3.5 rounded-xl border border-slate-200">
              <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
                Total Login Volume
              </span>
              <p className="text-xl sm:text-2xl font-bold text-slate-900 mt-1 tabular-nums">
                {formatINR(summary.totalLoginAmount)}
              </p>
              <span className="text-[11px] text-slate-500 mt-0.5 block">
                Total loan value logged
              </span>
            </div>

            <div className="bg-emerald-50/70 p-3.5 rounded-xl border border-emerald-200">
              <div className="flex items-center justify-between gap-1">
                <span className="text-[11px] font-semibold text-emerald-800 uppercase tracking-wider">
                  Disbursed Volume
                </span>
                <span className="px-1.5 py-0.5 rounded-md bg-emerald-100 text-emerald-800 border border-emerald-200/80 text-[10px] font-semibold tabular-nums whitespace-nowrap">
                  {summary.totalDisbursed} Cases &bull; {conversionRate}%
                </span>
              </div>
              <p className="text-xl sm:text-2xl font-bold text-emerald-900 mt-1 tabular-nums">
                {formatINR(summary.totalDisbursedAmount)}
              </p>
              <span className="text-[11px] text-emerald-700 mt-0.5 block font-medium">
                Sanctioned &amp; disbursed value
              </span>
            </div>

            <div className="bg-white p-3.5 rounded-xl border border-slate-200 col-span-2 lg:col-span-1">
              <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
                Follow-ups Today
              </span>
              <p className="text-xl sm:text-2xl font-bold text-amber-600 mt-1 tabular-nums">
                {summary.todayFollowUps}
              </p>
              <span className="text-[11px] text-slate-500 mt-0.5 block">
                Pending client follow-ups
              </span>
            </div>
          </section>

          {/* Unified Single-Row Filter & Date Toolbar */}
          {activeTab !== "users" && (
            <section className="bg-white rounded-xl border border-slate-200 p-3">
              <div className="flex flex-wrap items-center gap-2.5">
                {/* Search Input */}
                <form onSubmit={handleSearchSubmit} className="relative flex-1 min-w-[200px]">
                  <SearchIcon className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Search client, phone, bank..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-8 pr-3 py-1.5 border border-slate-200 rounded-lg text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 bg-slate-50/50"
                  />
                </form>

                {/* Location Dropdown */}
                <select
                  aria-label="Filter by location"
                  value={selectedLocation}
                  onChange={(e) => {
                    setSelectedLocation(e.target.value as "" | "Delhi" | "Noida");
                    setSelectedManagerId("");
                    setSelectedAgentId("");
                  }}
                  className="px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs font-medium text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                >
                  <option value="">All Locations</option>
                  <option value="Delhi">Delhi</option>
                  <option value="Noida">Noida</option>
                </select>

                {/* Manager Dropdown */}
                <select
                  aria-label="Filter by manager"
                  value={selectedManagerId}
                  onChange={(e) => {
                    setSelectedManagerId(e.target.value);
                    setSelectedAgentId("");
                  }}
                  className="px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs font-medium text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 max-w-[190px]"
                >
                  <option value="">
                    {selectedLocation ? `All ${selectedLocation} Managers` : "All Managers"}
                  </option>
                  {availableManagers
                    .filter((m) => !selectedLocation || m.location === selectedLocation)
                    .map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} ({m.location || "Noida"})
                      </option>
                    ))}
                </select>

                {/* Date Range Inputs */}
                <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 px-2 py-1 rounded-lg">
                  <span className="text-[11px] font-medium text-slate-500">From</span>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => {
                      setIsManualDateFilter(true);
                      setStartDate(e.target.value);
                    }}
                    className="bg-transparent text-xs font-medium text-slate-800 focus:outline-none tabular-nums"
                  />
                  <span className="text-[11px] font-medium text-slate-400">–</span>
                  <span className="text-[11px] font-medium text-slate-500">To</span>
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => {
                      setIsManualDateFilter(true);
                      setEndDate(e.target.value);
                    }}
                    className="bg-transparent text-xs font-medium text-slate-800 focus:outline-none tabular-nums"
                  />
                </div>

                {/* Quick Filter Pills */}
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => applyPresetRange("today")}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium transition ${
                      startDate === todayDate && endDate === todayDate
                        ? "bg-indigo-600 text-white"
                        : "bg-slate-100 hover:bg-slate-200 text-slate-700"
                    }`}
                  >
                    Today
                  </button>
                  <button
                    type="button"
                    onClick={() => applyPresetRange("7days")}
                    className="px-2.5 py-1 rounded-md text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-700 transition"
                  >
                    7D
                  </button>
                  <button
                    type="button"
                    onClick={() => applyPresetRange("month")}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium transition ${
                      isCurrentMonthActive && !isSearchingAllByDefault
                        ? "bg-indigo-600 text-white"
                        : "bg-slate-100 hover:bg-slate-200 text-slate-700"
                    }`}
                  >
                    This Month
                  </button>
                  {(startDate || endDate || selectedAgentId) && (
                    <button
                      type="button"
                      onClick={() => {
                        applyPresetRange("all");
                        setSelectedAgentId("");
                      }}
                      className="px-2.5 py-1 rounded-md text-xs font-medium bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200/70 transition"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>
            </section>
          )}

          {/* View: User Directory */}
          {activeTab === "users" ? (
            <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">
                    User Directory &amp; Credentials
                  </h2>
                  <p className="text-xs text-slate-500">
                    Manage login accounts for Admin, Managers, and Agents. Click location pill to toggle Delhi/Noida.
                  </p>
                </div>
                <button
                  onClick={openCreateUserModal}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-medium transition shrink-0"
                >
                  <PlusIcon className="w-3.5 h-3.5" />
                  <span>Add User</span>
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                      <th className="py-2.5 px-4">Name &amp; Email</th>
                      <th className="py-2.5 px-4">Password</th>
                      <th className="py-2.5 px-4">Role</th>
                      <th className="py-2.5 px-4">Location</th>
                      <th className="py-2.5 px-4">Reporting Manager</th>
                      <th className="py-2.5 px-4">Phone</th>
                      <th className="py-2.5 px-4 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-xs text-slate-700">
                    {usersList.map((u) => (
                      <tr key={u.id} className="hover:bg-slate-50/80 transition">
                        <td className="py-2.5 px-4">
                          <div className="font-semibold text-slate-900">{u.name}</div>
                          <div className="text-[11px] text-slate-500">{u.email}</div>
                        </td>
                        <td className="py-2.5 px-4">
                          <span
                            title="Click to select & copy"
                            className="font-mono bg-amber-50 text-amber-900 border border-amber-200/80 px-2 py-0.5 rounded text-[11px] font-semibold select-all inline-block"
                          >
                            {u.password || "-"}
                          </span>
                        </td>
                        <td className="py-2.5 px-4">
                          <span
                            className={`px-2 py-0.5 rounded-md font-semibold text-[10px] uppercase border ${
                              u.role === "admin"
                                ? "bg-indigo-50 text-indigo-700 border-indigo-200"
                                : u.role === "manager"
                                ? "bg-blue-50 text-blue-700 border-blue-200"
                                : "bg-emerald-50 text-emerald-700 border-emerald-200"
                            }`}
                          >
                            {u.role}
                          </span>
                        </td>
                        <td className="py-2.5 px-4">
                          {u.role === "admin" ? (
                            <span className="text-slate-400 text-[11px]">All</span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleToggleUserLocation(u)}
                              title="Click to switch between Delhi and Noida"
                              className={`px-2 py-0.5 rounded-md font-semibold text-[10px] uppercase transition cursor-pointer border ${
                                u.location === "Delhi"
                                  ? "bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border-indigo-200"
                                  : "bg-teal-50 text-teal-700 hover:bg-teal-100 border-teal-200"
                              }`}
                            >
                              {u.location || "Noida"} ⇄
                            </button>
                          )}
                        </td>
                        <td className="py-2.5 px-4">
                          {u.role === "agent" ? (
                            u.manager ? (
                              <span className="font-medium text-slate-800">{u.manager.name}</span>
                            ) : (
                              <span className="text-amber-600 font-medium">Unassigned</span>
                            )
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                        <td className="py-2.5 px-4 font-mono text-[11px] text-slate-600">
                          {u.phone || "—"}
                        </td>
                        <td className="py-2.5 px-4 text-right">
                          <button
                            onClick={() => handleToggleUserStatus(u)}
                            className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border transition ${
                              u.isActive
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100"
                                : "bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100"
                            }`}
                          >
                            {u.isActive ? "Active" : "Inactive"}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          ) : activeTab === "teams" ? (
            <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">
                    Managers Team Overview
                  </h2>
                  <p className="text-xs text-slate-500">
                    Performance breakdown by reporting Manager. Click Filter Leads to inspect a team.
                  </p>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                      <th className="py-2.5 px-4">Manager</th>
                      <th className="py-2.5 px-4 text-center">Agents</th>
                      <th className="py-2.5 px-4 text-center">Leads</th>
                      <th className="py-2.5 px-4 text-center">Logins</th>
                      <th className="py-2.5 px-4 text-right">Login Volume</th>
                      <th className="py-2.5 px-4 text-center">Disbursed</th>
                      <th className="py-2.5 px-4 text-right">Disbursed Volume</th>
                      <th className="py-2.5 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-xs text-slate-700">
                    {managerTeams.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="py-12 text-center text-slate-500">
                          No manager accounts found for current filter.
                        </td>
                      </tr>
                    ) : (
                      managerTeams.map((m) => (
                        <tr key={m.managerId} className="hover:bg-slate-50/80 transition">
                          <td className="py-2.5 px-4">
                            <div className="flex items-center gap-2">
                              <span className="font-semibold text-slate-900">{m.managerName}</span>
                              <span
                                className={`px-1.5 py-0.5 rounded text-[10px] font-semibold uppercase border ${
                                  m.location === "Delhi"
                                    ? "bg-indigo-50 text-indigo-700 border-indigo-200"
                                    : "bg-teal-50 text-teal-700 border-teal-200"
                                }`}
                              >
                                {m.location || "Noida"}
                              </span>
                            </div>
                            <div className="text-[11px] text-slate-500">{m.managerEmail}</div>
                          </td>
                          <td className="py-2.5 px-4 text-center tabular-nums">
                            <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-medium">
                              {m.teamCount}
                            </span>
                          </td>
                          <td className="py-2.5 px-4 text-center font-semibold text-slate-900 tabular-nums">
                            {m.leadsCount}
                          </td>
                          <td className="py-2.5 px-4 text-center tabular-nums">
                            <span className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 font-semibold border border-blue-200/70">
                              {m.loginsCount}
                            </span>
                          </td>
                          <td className="py-2.5 px-4 text-right font-semibold text-slate-900 tabular-nums">
                            {formatINR(m.loginAmount)}
                          </td>
                          <td className="py-2.5 px-4 text-center tabular-nums">
                            <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 font-semibold border border-emerald-200/70">
                              {m.disbursedCount}
                            </span>
                          </td>
                          <td className="py-2.5 px-4 text-right font-bold text-emerald-700 tabular-nums">
                            {formatINR(m.disbursedAmount)}
                          </td>
                          <td className="py-2.5 px-4 text-right">
                            <button
                              onClick={() => {
                                setSelectedManagerId(m.managerId);
                                setActiveTab("leads");
                              }}
                              className="px-2.5 py-1 rounded-md border border-slate-200 bg-white hover:bg-slate-100 text-xs font-medium text-slate-700 transition"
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
            </section>
          ) : activeTab === "agents" ? (
            <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">
                    Individual Agent Performance &amp; EOD Compliance
                  </h2>
                  <p className="text-xs text-slate-500">
                    Track which agents updated EOD in the selected date range ({startDate && endDate ? `${startDate} to ${endDate}` : startDate || "All Dates"}).
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {/* EOD Update Status Filter Pills */}
                  <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg border border-slate-200">
                    <button
                      type="button"
                      onClick={() => setAgentUpdateFilter("all")}
                      className={`px-2.5 py-1 rounded-md text-xs font-semibold transition ${
                        agentUpdateFilter === "all"
                          ? "bg-white text-slate-900 shadow-2xs"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      All ({agentPerformance.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setAgentUpdateFilter("updated")}
                      className={`px-2.5 py-1 rounded-md text-xs font-semibold transition ${
                        agentUpdateFilter === "updated"
                          ? "bg-emerald-600 text-white shadow-2xs"
                          : "text-emerald-700 hover:bg-emerald-50"
                      }`}
                    >
                      Updated ({updatedAgentsCount})
                    </button>
                    <button
                      type="button"
                      onClick={() => setAgentUpdateFilter("not_updated")}
                      className={`px-2.5 py-1 rounded-md text-xs font-semibold transition ${
                        agentUpdateFilter === "not_updated"
                          ? "bg-rose-600 text-white shadow-2xs"
                          : "text-rose-700 hover:bg-rose-50"
                      }`}
                    >
                      Not Updated ({notUpdatedAgentsCount})
                    </button>
                  </div>

                  {!(startDate === todayDate && endDate === todayDate) && (
                    <button
                      type="button"
                      onClick={() => applyPresetRange("today")}
                      className="px-2.5 py-1.5 rounded-lg border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold transition"
                    >
                      Check Today
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleExportAgents}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition"
                  >
                    <DownloadIcon className="w-3.5 h-3.5" />
                    <span>Download Excel</span>
                  </button>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                      <th className="py-2.5 px-4">Agent</th>
                      <th className="py-2.5 px-4">Manager</th>
                      <th className="py-2.5 px-4 text-center">EOD Status</th>
                      <th className="py-2.5 px-4 text-center">Leads</th>
                      <th className="py-2.5 px-4 text-center">Logins</th>
                      <th className="py-2.5 px-4 text-right">Login Volume</th>
                      <th className="py-2.5 px-4 text-center">Disbursed</th>
                      <th className="py-2.5 px-4 text-right">Disbursed Volume</th>
                      <th className="py-2.5 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-xs text-slate-700">
                    {filteredAgents.length === 0 ? (
                      <tr>
                        <td colSpan={9} className="py-12 text-center text-slate-500">
                          No agents match the selected filter.
                        </td>
                      </tr>
                    ) : (
                      filteredAgents.map((ag) => (
                        <tr key={ag.agentId} className="hover:bg-slate-50/80 transition">
                          <td className="py-2.5 px-4">
                            <div className="flex items-center gap-2">
                              <span className="font-semibold text-slate-900">{ag.agentName}</span>
                              <span
                                className={`px-1.5 py-0.5 rounded text-[10px] font-semibold uppercase border ${
                                  ag.location === "Delhi"
                                    ? "bg-indigo-50 text-indigo-700 border-indigo-200"
                                    : "bg-teal-50 text-teal-700 border-teal-200"
                                }`}
                              >
                                {ag.location || "Noida"}
                              </span>
                            </div>
                            {(ag.agentPhone || ag.agentEmail) && (
                              <div className="text-[11px] text-slate-500 mt-0.5">
                                {ag.agentPhone || ag.agentEmail}
                              </div>
                            )}
                          </td>
                          <td className="py-2.5 px-4 text-slate-600">{ag.managerName}</td>
                          <td className="py-2.5 px-4 text-center">
                            {ag.leadsCount > 0 ? (
                              <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                Updated
                              </span>
                            ) : (
                              <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-semibold bg-rose-50 text-rose-700 border border-rose-200">
                                Not Updated
                              </span>
                            )}
                          </td>
                          <td className="py-2.5 px-4 text-center font-semibold text-slate-900 tabular-nums">
                            {ag.leadsCount}
                          </td>
                          <td className="py-2.5 px-4 text-center tabular-nums">
                            <span className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 font-semibold border border-blue-200/70">
                              {ag.loginsCount}
                            </span>
                          </td>
                          <td className="py-2.5 px-4 text-right font-semibold text-slate-900 tabular-nums">
                            {formatINR(ag.loginAmount)}
                          </td>
                          <td className="py-2.5 px-4 text-center tabular-nums">
                            <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 font-semibold border border-emerald-200/70">
                              {ag.disbursedCount}
                            </span>
                          </td>
                          <td className="py-2.5 px-4 text-right font-bold text-emerald-700 tabular-nums">
                            {formatINR(ag.disbursedAmount)}
                          </td>
                          <td className="py-2.5 px-4 text-right">
                            <button
                              onClick={() => {
                                setSelectedAgentId(ag.agentId);
                                setActiveTab("leads");
                              }}
                              className="px-2.5 py-1 rounded-md border border-slate-200 bg-white hover:bg-slate-100 text-xs font-medium text-slate-700 transition"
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
            </section>
          ) : (
            /* High-Density 6-Column Leads / Disbursals Table (Zero Horizontal Scroll) */
            <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
              <table className="w-full text-left border-collapse table-fixed">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                    <th className="py-2.5 px-3.5 w-[23%]">Client &amp; Contact</th>
                    <th className="py-2.5 px-3.5 w-[20%]">Income &amp; Requirement</th>
                    <th className="py-2.5 px-3.5 w-[19%]">Disbursed Deal</th>
                    <th className="py-2.5 px-3.5 w-[16%]">Agent &amp; Manager</th>
                    <th className="py-2.5 px-3.5 w-[13%]">Timeline</th>
                    <th className="py-2.5 px-3.5 w-[9%] text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-xs text-slate-700">
                  {loading ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-slate-500">
                        Loading pipeline records...
                      </td>
                    </tr>
                  ) : displayedLeads.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-slate-500">
                        No records found matching current criteria.
                      </td>
                    </tr>
                  ) : (
                    displayedLeads.map((lead) => {
                      const isDisbursedLead = lead.isDisbursed || lead.status === "Disbursed";
                      const isLoginLead = lead.isSentForLogin || lead.status === "Sent For Login";
                      const bankLabel = normalizeBankName(
                        isDisbursedLead
                          ? lead.disbursedBank || lead.bankName
                          : lead.bankName
                      );
                      const dealAmount = isDisbursedLead
                        ? lead.disbursedAmount || lead.loginAmount
                        : lead.loginAmount;

                      return (
                        <tr key={lead.id} className="hover:bg-slate-50/90 transition align-middle">
                          {/* 1. Client & Contact */}
                          <td className="py-2.5 px-3.5">
                            <div className="font-semibold text-slate-900 truncate" title={lead.clientName}>
                              {lead.clientName}
                            </div>
                            <div className="flex items-center gap-1.5 mt-0.5">
                              <button
                                type="button"
                                onClick={() => handleCopyPhone(lead.id, lead.clientPhone)}
                                title="Click to copy phone number"
                                className="inline-flex items-center gap-1 font-mono text-[11px] text-slate-600 hover:text-indigo-600 transition cursor-pointer"
                              >
                                <PhoneIcon className="w-3 h-3 text-slate-400 shrink-0" />
                                <span>{lead.clientPhone}</span>
                              </button>
                              {copiedPhoneId === lead.id && (
                                <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded">
                                  Copied
                                </span>
                              )}
                            </div>
                            <div
                              className="text-[11px] text-slate-500 truncate mt-0.5"
                              title={lead.company}
                            >
                              {lead.company}
                            </div>
                          </td>

                          {/* 2. Income & Requirement */}
                          <td className="py-2.5 px-3.5">
                            <div className="font-semibold text-slate-900 tabular-nums">
                              {formatINR(lead.salary)}
                              <span className="text-[11px] font-normal text-slate-500">/mo</span>
                            </div>
                            <div
                              className="text-[11px] text-slate-600 truncate mt-0.5"
                              title={lead.requirement}
                            >
                              {lead.requirement}
                            </div>
                          </td>

                          {/* 3. Disbursed Deal */}
                          <td className="py-2.5 px-3.5">
                            {isDisbursedLead ? (
                              <div>
                                <div className="flex items-center gap-1.5">
                                  <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-semibold uppercase tracking-wide bg-emerald-50 text-emerald-700 border border-emerald-200/80">
                                    {bankLabel}
                                  </span>
                                </div>
                                <div className="font-bold text-slate-900 tabular-nums mt-1 text-xs">
                                  {formatINR(dealAmount)}
                                </div>
                              </div>
                            ) : isLoginLead ? (
                              <div>
                                <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-semibold uppercase tracking-wide bg-blue-50 text-blue-700 border border-blue-200/80">
                                  {bankLabel} &bull; Login
                                </span>
                                <div className="font-semibold text-slate-800 tabular-nums mt-1 text-xs">
                                  {formatINR(lead.loginAmount)}
                                </div>
                              </div>
                            ) : (
                              <div>{getStatusBadge(lead.status, false, false)}</div>
                            )}
                          </td>

                          {/* 4. Agent & Manager */}
                          <td className="py-2.5 px-3.5">
                            <div className="font-medium text-slate-900 truncate" title={lead.agentName}>
                              {lead.agentName}
                            </div>
                            <div
                              className="text-[11px] text-slate-500 truncate mt-0.5"
                              title={`Mgr: ${lead.managerName}`}
                            >
                              Mgr: {lead.managerName}
                            </div>
                          </td>

                          {/* 5. Timeline */}
                          <td className="py-2.5 px-3.5 whitespace-nowrap">
                            <div className="text-[11px] font-medium text-slate-800 tabular-nums">
                              {lead.date}
                            </div>
                            {lead.followUpDate ? (
                              <div className="inline-flex items-center gap-1 mt-1 px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200/80 text-[10px] font-medium tabular-nums">
                                <CalendarIcon className="w-2.5 h-2.5" />
                                <span>{lead.followUpDate}</span>
                              </div>
                            ) : (
                              <div className="text-[11px] text-slate-400 mt-0.5">—</div>
                            )}
                          </td>

                          {/* 6. Actions */}
                          <td className="py-2.5 px-3.5 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => setDrawerLead(lead)}
                              className="px-2.5 py-1 rounded-md border border-slate-200 bg-white hover:bg-indigo-50 hover:text-indigo-700 hover:border-indigo-200 text-xs font-medium text-slate-700 transition"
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
            </section>
          )}
        </main>
      </div>

      {/* Right-Side Slide-Over Drawer for Lead Details */}
      {drawerLead && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]"
            onClick={() => setDrawerLead(null)}
          />
          <div className="relative z-10 w-full max-w-md bg-white h-full border-l border-slate-200 shadow-2xl flex flex-col">
            {/* Drawer Header */}
            <div className="px-5 py-4 border-b border-slate-200 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-base font-bold text-slate-900 truncate">
                    {drawerLead.clientName}
                  </h2>
                  {getStatusBadge(
                    drawerLead.status,
                    drawerLead.isDisbursed,
                    drawerLead.isSentForLogin
                  )}
                </div>
                <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1.5">
                  <BuildingIcon className="w-3.5 h-3.5 text-slate-400" />
                  <span>{drawerLead.company}</span>
                </p>
              </div>

              <button
                type="button"
                onClick={() => setDrawerLead(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition"
              >
                <XCircleIcon className="w-5 h-5" />
              </button>
            </div>

            {/* Drawer Body */}
            <div className="flex-1 overflow-y-auto p-5 space-y-5 text-xs">
              {/* Deal Highlight Card */}
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Deal Summary
                  </span>
                  <span className="text-[11px] font-mono text-slate-500 tabular-nums">
                    Logged {drawerLead.date}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="p-2.5 rounded-lg bg-white border border-slate-200">
                    <span className="text-[10px] font-semibold uppercase text-slate-500 block">
                      Disbursed
                    </span>
                    <span className="text-sm font-bold text-emerald-700 tabular-nums block mt-0.5">
                      {drawerLead.isDisbursed || drawerLead.status === "Disbursed"
                        ? formatINR(drawerLead.disbursedAmount || drawerLead.loginAmount)
                        : "—"}
                    </span>
                    {(drawerLead.isDisbursed || drawerLead.status === "Disbursed") && (
                      <span className="text-[11px] text-slate-600 block mt-0.5">
                        {normalizeBankName(drawerLead.disbursedBank || drawerLead.bankName)}
                        {drawerLead.disbursedDate ? ` • ${drawerLead.disbursedDate}` : ""}
                      </span>
                    )}
                  </div>

                  <div className="p-2.5 rounded-lg bg-white border border-slate-200">
                    <span className="text-[10px] font-semibold uppercase text-slate-500 block">
                      Login Submitted
                    </span>
                    <span className="text-sm font-bold text-slate-900 tabular-nums block mt-0.5">
                      {drawerLead.isSentForLogin ? formatINR(drawerLead.loginAmount) : "—"}
                    </span>
                    {drawerLead.isSentForLogin && (
                      <span className="text-[11px] text-slate-600 block mt-0.5">
                        {normalizeBankName(drawerLead.bankName)}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Client & Financial Info */}
              <div className="space-y-2.5">
                <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Client &amp; Requirement
                </h3>
                <div className="rounded-xl border border-slate-200 divide-y divide-slate-200 bg-white">
                  <div className="px-3.5 py-2.5 flex items-center justify-between gap-2">
                    <span className="text-slate-500">Phone</span>
                    <button
                      type="button"
                      onClick={() => handleCopyPhone(drawerLead.id, drawerLead.clientPhone)}
                      className="font-mono font-semibold text-slate-900 hover:text-indigo-600 flex items-center gap-1.5"
                    >
                      <span>{drawerLead.clientPhone}</span>
                      <span className="text-[10px] text-indigo-600">
                        {copiedPhoneId === drawerLead.id ? "Copied!" : "Copy"}
                      </span>
                    </button>
                  </div>
                  <div className="px-3.5 py-2.5 flex items-center justify-between gap-2">
                    <span className="text-slate-500">Monthly Salary</span>
                    <span className="font-semibold text-slate-900 tabular-nums">
                      {formatINR(drawerLead.salary)}/mo
                    </span>
                  </div>
                  <div className="px-3.5 py-2.5 flex items-start justify-between gap-4">
                    <span className="text-slate-500 shrink-0">Requirement</span>
                    <span className="font-medium text-slate-900 text-right">
                      {drawerLead.requirement}
                    </span>
                  </div>
                </div>
              </div>

              {/* Team Ownership & Follow-up */}
              <div className="space-y-2.5">
                <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Ownership &amp; Schedule
                </h3>
                <div className="rounded-xl border border-slate-200 divide-y divide-slate-200 bg-white">
                  <div className="px-3.5 py-2.5 flex items-center justify-between gap-2">
                    <span className="text-slate-500">Agent</span>
                    <span className="font-semibold text-slate-900">{drawerLead.agentName}</span>
                  </div>
                  <div className="px-3.5 py-2.5 flex items-center justify-between gap-2">
                    <span className="text-slate-500">Reporting Manager</span>
                    <span className="font-medium text-slate-800">{drawerLead.managerName}</span>
                  </div>
                  <div className="px-3.5 py-2.5 flex items-center justify-between gap-2">
                    <span className="text-slate-500">Next Follow-up</span>
                    <span className="font-medium text-slate-800 tabular-nums">
                      {drawerLead.followUpDate
                        ? `${drawerLead.followUpDate}${
                            drawerLead.followUpTime ? ` • ${drawerLead.followUpTime}` : ""
                          }`
                        : "None scheduled"}
                    </span>
                  </div>
                </div>
              </div>

              {/* Full Remarks */}
              <div className="space-y-2">
                <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Remarks &amp; Notes
                </h3>
                <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-700 leading-relaxed whitespace-pre-wrap">
                  {drawerLead.remarks || "No remarks recorded for this lead."}
                </div>
              </div>

              {/* Status History */}
              <div className="space-y-2">
                <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Pipeline History
                </h3>
                <div className="space-y-2 pl-2 border-l-2 border-slate-200">
                  <div className="pl-3 relative">
                    <span className="w-2 h-2 rounded-full bg-slate-400 absolute -left-[5px] top-1" />
                    <div className="font-medium text-slate-900">Lead Logged</div>
                    <div className="text-[11px] text-slate-500 tabular-nums">
                      {drawerLead.date} by {drawerLead.agentName}
                    </div>
                  </div>
                  {drawerLead.isSentForLogin && (
                    <div className="pl-3 relative">
                      <span className="w-2 h-2 rounded-full bg-blue-500 absolute -left-[5px] top-1" />
                      <div className="font-medium text-slate-900">
                        Sent for Login ({normalizeBankName(drawerLead.bankName)})
                      </div>
                      <div className="text-[11px] text-slate-500 tabular-nums">
                        {formatINR(drawerLead.loginAmount)}
                      </div>
                    </div>
                  )}
                  {(drawerLead.isDisbursed || drawerLead.status === "Disbursed") && (
                    <div className="pl-3 relative">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 absolute -left-[5px] top-1" />
                      <div className="font-semibold text-emerald-800">
                        Disbursed ({normalizeBankName(drawerLead.disbursedBank || drawerLead.bankName)})
                      </div>
                      <div className="text-[11px] text-emerald-700 tabular-nums">
                        {formatINR(drawerLead.disbursedAmount || drawerLead.loginAmount)}
                        {drawerLead.disbursedDate ? ` on ${drawerLead.disbursedDate}` : ""}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="px-5 py-3 border-t border-slate-200 bg-slate-50 flex justify-end">
              <button
                type="button"
                onClick={() => setDrawerLead(null)}
                className="px-4 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-xs font-medium text-slate-700 transition"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create User Modal */}
      {isUserModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/50 backdrop-blur-[1px] flex items-start sm:items-center justify-center p-3 sm:p-4">
          <div className="my-auto bg-white rounded-2xl max-w-md w-full p-5 sm:p-6 shadow-2xl border border-slate-200 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Create User Account
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Set up credentials for Managers and Agents.
                </p>
              </div>
              <span className="text-[11px] bg-indigo-50 text-indigo-700 border border-indigo-200 font-semibold px-2.5 py-0.5 rounded-md">
                Admin
              </span>
            </div>

            {modalError && (
              <div className="mt-3 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
                {modalError}
              </div>
            )}

            <form onSubmit={handleCreateUserSubmit} className="mt-4 space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Account Role *
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setModalRole("agent")}
                    className={`py-2 px-3 rounded-lg font-semibold text-xs border transition ${
                      modalRole === "agent"
                        ? "bg-indigo-600 text-white border-indigo-600"
                        : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    Agent
                  </button>
                  <button
                    type="button"
                    onClick={() => setModalRole("manager")}
                    className={`py-2 px-3 rounded-lg font-semibold text-xs border transition ${
                      modalRole === "manager"
                        ? "bg-indigo-600 text-white border-indigo-600"
                        : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    Manager
                  </button>
                </div>
              </div>

              {/* Dynamic Manager Dropdown when creating an Agent */}
              {modalRole === "agent" && (
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                  <label className="block text-xs font-semibold text-slate-800 mb-1">
                    Assign Reporting Manager *
                  </label>
                  {availableManagers.length === 0 ? (
                    <div className="text-xs text-amber-700 font-medium">
                      Please create a Manager account first before onboarding Agents.
                    </div>
                  ) : (
                    <select
                      required
                      value={modalManagerId}
                      onChange={(e) => {
                        const mgrId = e.target.value;
                        setModalManagerId(mgrId);
                        const selectedMgr = availableManagers.find((m) => m.id === mgrId);
                        if (selectedMgr?.location) {
                          setModalLocation(selectedMgr.location === "Delhi" ? "Delhi" : "Noida");
                        }
                      }}
                      className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-xs text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 font-medium"
                    >
                      <option value="">-- Select Reporting Manager --</option>
                      {availableManagers.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name} ({m.location || "Noida"})
                        </option>
                      ))}
                    </select>
                  )}
                  <p className="text-[11px] text-slate-500 mt-1">
                    This agent will report under the selected manager.
                  </p>
                </div>
              )}

              {/* Location Selector for both Manager & Agent */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Branch Location *
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setModalLocation("Delhi")}
                    className={`py-2 px-3 rounded-lg font-semibold text-xs border transition ${
                      modalLocation === "Delhi"
                        ? "bg-indigo-600 text-white border-indigo-600"
                        : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    Delhi
                  </button>
                  <button
                    type="button"
                    onClick={() => setModalLocation("Noida")}
                    className={`py-2 px-3 rounded-lg font-semibold text-xs border transition ${
                      modalLocation === "Noida"
                        ? "bg-teal-600 text-white border-teal-600"
                        : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    Noida
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Rahul Verma"
                  value={modalName}
                  onChange={(e) => setModalName(e.target.value)}
                  className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Email Address (Login ID) *
                </label>
                <input
                  type="email"
                  required
                  placeholder="e.g. rahul@company.com"
                  value={modalEmail}
                  onChange={(e) => setModalEmail(e.target.value)}
                  className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Contact Phone Number
                </label>
                <input
                  type="tel"
                  placeholder="e.g. 9876543210"
                  value={modalPhone}
                  onChange={(e) => setModalPhone(e.target.value)}
                  className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Password *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Set initial password (e.g. rahul123)"
                  value={modalPassword}
                  onChange={(e) => setModalPassword(e.target.value)}
                  className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 font-mono"
                />
              </div>

              <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsUserModalOpen(false)}
                  className="px-3.5 py-1.5 border border-slate-200 rounded-lg text-xs font-medium text-slate-700 hover:bg-slate-50 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creatingUser || (modalRole === "agent" && availableManagers.length === 0)}
                  className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-medium disabled:opacity-60 transition"
                >
                  {creatingUser ? "Creating..." : `Create ${modalRole.toUpperCase()}`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
