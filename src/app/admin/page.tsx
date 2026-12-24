"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import { useRouter } from "next/navigation";
import DashboardShell, { NavItem } from "@/components/layout/DashboardShell";
import KpiCard from "@/components/ui/KpiCard";
import DateRangeToolbar from "@/components/filters/DateRangeToolbar";
import AdminLeadsTable from "@/components/admin/AdminLeadsTable";
import AdminTeamsTable from "@/components/admin/AdminTeamsTable";
import AdminAgentsTable, { EodComplianceFilter } from "@/components/admin/AdminAgentsTable";
import AdminUsersTable from "@/components/admin/AdminUsersTable";
import LeadDetailDrawer from "@/components/admin/LeadDetailDrawer";
import CreateUserModal from "@/components/admin/CreateUserModal";
import {
  UsersIcon,
  UserPlusIcon,
  BriefcaseIcon,
  ShieldIcon,
  CheckCircleIcon,
  DownloadIcon,
  BarChartIcon,
} from "@/components/Icons";
import {
  formatINR,
  exportToCSV,
  getCurrentMonthRange,
  getLast7DaysRange,
  getNextBranchLocation,
  getTodayIST,
  inferManagerLocation,
  isDelhiManagerName,
} from "@/lib/utils";
import {
  UserSession,
  UserItem,
  ManagerOption,
  ManagerTeamSummary,
  AgentPerformance,
  LeadRecord,
  BranchLocation,
} from "@/types/eod";

type AdminTab = "leads" | "disbursed" | "teams" | "agents" | "users";

export default function AdminPage() {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<UserSession | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [activeTab, setActiveTab] = useState<AdminTab>("leads");

  // Data States
  const [leads, setLeads] = useState<LeadRecord[]>([]);
  const [managersSummary, setManagersSummary] = useState<ManagerTeamSummary[]>([]);
  const [agentsSummary, setAgentsSummary] = useState<AgentPerformance[]>([]);
  const [managersList, setManagersList] = useState<ManagerOption[]>([]);
  const [users, setUsers] = useState<UserItem[]>([]);
  const [todayDate, setTodayDate] = useState<string>("");
  const [usersLoaded, setUsersLoaded] = useState<boolean>(false);

  const [stats, setStats] = useState({
    totalLeads: 0,
    totalLogins: 0,
    totalLoginAmount: 0,
    totalDisbursed: 0,
    totalDisbursedAmount: 0,
    todayFollowUps: 0,
    totalManagers: 0,
    totalAgents: 0,
  });

  // Filters
  const [startDate, setStartDate] = useState<string>("");
  const [endDate, setEndDate] = useState<string>("");
  const [isManualDateFilter, setIsManualDateFilter] = useState<boolean>(false);
  const [monthRange, setMonthRange] = useState<{ start: string; end: string } | null>(null);
  const [sevenDaysRange, setSevenDaysRange] = useState<{ start: string; end: string } | null>(null);

  const [locationFilter, setLocationFilter] = useState<"all" | BranchLocation>("all");
  const [selectedManagerId, setSelectedManagerId] = useState<string>("all");
  const [selectedAgentId, setSelectedAgentId] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [debouncedSearch, setDebouncedSearch] = useState<string>("");
  const [eodStatusFilter, setEodStatusFilter] = useState<EodComplianceFilter>("all");
  const [refreshTrigger, setRefreshTrigger] = useState<number>(0);

  // UI Overlays
  const [selectedLead, setSelectedLead] = useState<LeadRecord | null>(null);
  const [copiedPhoneId, setCopiedPhoneId] = useState<string | null>(null);
  const [isCreateUserOpen, setIsCreateUserOpen] = useState<boolean>(false);

  const syncedDelhiIdsRef = useRef<Set<string>>(new Set());

  // Initialize calendar month range on client only (Next.js 16 cacheComponents safe)
  useEffect(() => {
    const timer = setTimeout(() => {
      const range = getCurrentMonthRange();
      setMonthRange(range);
      setSevenDaysRange(getLast7DaysRange());
      setStartDate(range.start);
      setEndDate(range.end);
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  // Debounce search input (300ms)
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Auth Check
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
        setCurrentUser(data.user);
      } catch (err) {
        console.error(err);
        router.push("/login");
      }
    }
    checkAuth();
  }, [router]);

  const isSearchingAllByDefault =
    debouncedSearch.length > 0 && !isManualDateFilter;

  // Fetch Reports (with AbortController)
  useEffect(() => {
    if (!currentUser || !monthRange) return;
    const controller = new AbortController();

    async function loadReports() {
      try {
        const params = new URLSearchParams();
        if (!isSearchingAllByDefault) {
          if (startDate) params.append("startDate", startDate);
          if (endDate) params.append("endDate", endDate);
        }
        if (locationFilter !== "all") params.append("location", locationFilter);
        if (selectedManagerId !== "all") params.append("managerId", selectedManagerId);
        if (selectedAgentId !== "all") params.append("agentId", selectedAgentId);
        if (debouncedSearch) params.append("search", debouncedSearch);

        const res = await fetch(`/api/admin/reports?${params.toString()}`, {
          signal: controller.signal,
        });
        const data = await res.json();
        if (!controller.signal.aborted && res.ok) {
          setLeads(data.leads || []);
          const teams: ManagerTeamSummary[] = data.managerTeams || [];
          setManagersSummary(teams);
          setAgentsSummary(data.agentPerformance || []);
          setManagersList(
            Array.isArray(data.allManagers)
              ? data.allManagers
              : teams.map((tm) => ({
                  id: tm.managerId,
                  name: tm.managerName,
                  email: tm.managerEmail,
                  location: tm.location,
                }))
          );
          if (data.summary) setStats(data.summary);
          if (data.today) setTodayDate(data.today);
        }
      } catch (err) {
        if ((err as Error).name !== "AbortError") console.error(err);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    loadReports();
    return () => controller.abort();
  }, [
    currentUser,
    monthRange,
    startDate,
    endDate,
    isSearchingAllByDefault,
    locationFilter,
    selectedManagerId,
    selectedAgentId,
    debouncedSearch,
    refreshTrigger,
  ]);

  // Lazy load Users only when User Directory tab is active
  useEffect(() => {
    if (!currentUser || activeTab !== "users" || usersLoaded) return;
    const controller = new AbortController();

    async function loadUsers() {
      try {
        const res = await fetch("/api/admin/users", { signal: controller.signal });
        const data = await res.json();
        if (!controller.signal.aborted && res.ok) {
          setUsers(data.users || []);
          setUsersLoaded(true);
        }
      } catch (err) {
        if ((err as Error).name !== "AbortError") console.error(err);
      }
    }

    loadUsers();
    return () => controller.abort();
  }, [currentUser, activeTab, usersLoaded]);

  // Auto-sync Delhi managers in DB if still marked Noida
  useEffect(() => {
    if (!currentUser || managersList.length === 0) return;
    const toFix = managersList.filter(
      (m) =>
        isDelhiManagerName(m.name) &&
        m.location !== "Delhi" &&
        !syncedDelhiIdsRef.current.has(m.id)
    );
    if (toFix.length === 0) return;

    toFix.forEach((m) => syncedDelhiIdsRef.current.add(m.id));
    Promise.all(
      toFix.map((m) =>
        fetch("/api/admin/users", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ userId: m.id, location: "Delhi" }),
        })
      )
    )
      .then(() => setRefreshTrigger((prev) => prev + 1))
      .catch(console.error);
  }, [currentUser, managersList]);

  // Derived Location-filtered views
  const managerLocationMap = useMemo(() => {
    const map = new Map<string, string>();
    managersList.forEach((m) => {
      map.set(m.id, inferManagerLocation(m.name, m.location));
    });
    return map;
  }, [managersList]);

  const filteredManagersList = useMemo(() => {
    if (locationFilter === "all") return managersList;
    return managersList.filter(
      (m) => inferManagerLocation(m.name, m.location) === locationFilter
    );
  }, [managersList, locationFilter]);

  const filteredLeads = useMemo(() => {
    if (locationFilter === "all") return leads;
    return leads.filter((l) => {
      const loc =
        (l.managerId && managerLocationMap.get(l.managerId)) ||
        inferManagerLocation(l.managerName || "", l.location);
      return loc === locationFilter;
    });
  }, [leads, locationFilter, managerLocationMap]);

  const filteredManagersSummary = useMemo(() => {
    const normalized = managersSummary.map((tm) => ({
      ...tm,
      location: inferManagerLocation(tm.managerName, tm.location),
    }));
    return normalized.filter((tm) => {
      if (locationFilter !== "all" && tm.location !== locationFilter) return false;
      if (selectedManagerId !== "all" && tm.managerId !== selectedManagerId) return false;
      return true;
    });
  }, [managersSummary, locationFilter, selectedManagerId]);

  const filteredAgentsSummary = useMemo(() => {
    const normalized = agentsSummary.map((ag) => ({
      ...ag,
      location: inferManagerLocation(ag.managerName, ag.location),
    }));
    return normalized.filter((ag) => {
      if (locationFilter !== "all" && ag.location !== locationFilter) return false;
      if (selectedManagerId !== "all" && ag.managerId !== selectedManagerId) return false;
      return true;
    });
  }, [agentsSummary, locationFilter, selectedManagerId]);

  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      if (locationFilter !== "all") {
        const loc =
          u.role === "manager"
            ? inferManagerLocation(u.name, u.location)
            : u.manager
            ? inferManagerLocation(u.manager.name, u.location)
            : u.location || "Noida";
        if (loc !== locationFilter) return false;
      }
      if (
        selectedManagerId !== "all" &&
        u.id !== selectedManagerId &&
        u.manager?.id !== selectedManagerId
      ) {
        return false;
      }
      return true;
    });
  }, [users, locationFilter, selectedManagerId]);

  const displayedLeads = useMemo(() => {
    if (activeTab === "disbursed") {
      return filteredLeads.filter((l) => l.isDisbursed || l.status === "Disbursed");
    }
    return filteredLeads;
  }, [filteredLeads, activeTab]);

  // Handlers
  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
  };

  const handleCopyPhone = (leadId: string, phone: string) => {
    navigator.clipboard?.writeText(phone);
    setCopiedPhoneId(leadId);
    setTimeout(() => setCopiedPhoneId(null), 1500);
  };

  const handlePreset = (preset: "today" | "7days" | "month" | "all") => {
    if (preset === "today") {
      const today = todayDate || getTodayIST();
      setStartDate(today);
      setEndDate(today);
      setIsManualDateFilter(true);
    } else if (preset === "7days") {
      const range = sevenDaysRange || getLast7DaysRange();
      setSevenDaysRange(range);
      setStartDate(range.start);
      setEndDate(range.end);
      setIsManualDateFilter(true);
    } else if (preset === "month" && monthRange) {
      setStartDate(monthRange.start);
      setEndDate(monthRange.end);
      setIsManualDateFilter(debouncedSearch.length > 0);
    } else if (preset === "all") {
      setStartDate("");
      setEndDate("");
      setIsManualDateFilter(true);
    }
  };

  const handleExportCSV = () => {
    const dataToExport = displayedLeads.map((l) => ({
      Date: l.date,
      Location: l.location || "Noida",
      Agent: l.agentName,
      Manager: l.managerName,
      ClientName: l.clientName,
      ClientPhone: l.clientPhone,
      Company: l.company,
      Salary: l.salary,
      Requirement: l.requirement,
      Status: l.status,
      SentForLogin: l.isSentForLogin ? "Yes" : "No",
      LoginBank: l.bankName || "",
      LoginAmount: l.loginAmount || 0,
      IsDisbursed: l.isDisbursed ? "Yes" : "No",
      DisbursedBank: l.disbursedBank || "",
      DisbursedAmount: l.disbursedAmount || 0,
      FollowUpDate: l.followUpDate || "",
      FollowUpTime: l.followUpTime || "",
      Remarks: l.remarks || "",
    }));
    const suffix = startDate && endDate ? `${startDate}_to_${endDate}` : "all";
    exportToCSV(dataToExport, `admin-eod-report-${suffix}.csv`);
  };

  const handleDownloadComplianceExcel = () => {
    const dateLabel =
      startDate && endDate
        ? startDate === endDate
          ? startDate
          : `${startDate}_to_${endDate}`
        : todayDate || "all";

    const list = filteredAgentsSummary.filter((a) => {
      if (eodStatusFilter === "updated") return a.leadsCount > 0;
      if (eodStatusFilter === "not_updated") return a.leadsCount === 0;
      return true;
    });

    const rows = list.map((ag) => ({
      DateRange: dateLabel,
      AgentName: ag.agentName,
      Branch: ag.location,
      ReportingManager: ag.managerName,
      EODStatus: ag.leadsCount > 0 ? "Updated" : "Not Updated",
      LeadsOrUpdatesCount: ag.leadsCount,
      LoginsSent: ag.loginsCount,
      LoginVolume: ag.loginAmount,
      DisbursedCases: ag.disbursedCount,
      DisbursedVolume: ag.disbursedAmount,
    }));

    exportToCSV(rows, `agent-eod-compliance-${eodStatusFilter}-${dateLabel}.csv`);
  };

  const handleToggleUserStatus = async (userId: string, currentStatus: boolean) => {
    try {
      const res = await fetch(`/api/admin/users/${userId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !currentStatus }),
      });
      if (res.ok) {
        setUsersLoaded(false);
        setRefreshTrigger((prev) => prev + 1);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleToggleUserLocation = async (
    userId: string,
    currentLocation: BranchLocation
  ) => {
    const nextLocation: BranchLocation = getNextBranchLocation(currentLocation);
    try {
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, location: nextLocation }),
      });
      if (res.ok) {
        setUsersLoaded(false);
        setRefreshTrigger((prev) => prev + 1);
      }
    } catch (err) {
      console.error(err);
    }
  };

  if (!currentUser) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-slate-500 text-sm font-medium">
          Loading Executive Admin Portal...
        </div>
      </div>
    );
  }

  const conversionRate =
    stats.totalLoginAmount > 0
      ? ((stats.totalDisbursedAmount / stats.totalLoginAmount) * 100).toFixed(1)
      : "0.0";

  const is7DaysActive =
    !!sevenDaysRange &&
    startDate === sevenDaysRange.start &&
    endDate === sevenDaysRange.end;

  const isCurrentMonthActive =
    !!monthRange && startDate === monthRange.start && endDate === monthRange.end;

  const navItems: NavItem[] = [
    {
      id: "leads",
      label: "All Leads",
      icon: <BarChartIcon className="w-4 h-4 shrink-0" />,
      count: filteredLeads.length,
    },
    {
      id: "disbursed",
      label: "Disbursals",
      icon: <CheckCircleIcon className="w-4 h-4 shrink-0" />,
      count: stats.totalDisbursed,
    },
    {
      id: "teams",
      label: "Managers Teams",
      icon: <BriefcaseIcon className="w-4 h-4 shrink-0" />,
      count: filteredManagersSummary.length,
    },
    {
      id: "agents",
      label: "Individual Agents",
      icon: <UsersIcon className="w-4 h-4 shrink-0" />,
      count: filteredAgentsSummary.length,
    },
    {
      id: "users",
      label: "User Directory",
      icon: <ShieldIcon className="w-4 h-4 shrink-0" />,
      count: usersLoaded
        ? filteredUsers.length
        : selectedManagerId !== "all"
        ? filteredAgentsSummary.length + 1
        : locationFilter === "all"
        ? stats.totalManagers + stats.totalAgents + 1
        : stats.totalManagers + stats.totalAgents,
    },
  ];

  const eodCheckDate =
    startDate && endDate
      ? startDate === endDate
        ? startDate
        : `${startDate} to ${endDate}`
      : "All Time";

  return (
    <DashboardShell
      user={currentUser}
      workspaceSubtitle="Daily Tracking & Follow-up"
      navSectionLabel="Workspace"
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={(id) => setActiveTab(id as AdminTab)}
      pageTitle="Executive Administration & Operations"
      pageSubtitle={
        isSearchingAllByDefault
          ? `Searching all history for "${debouncedSearch}"`
          : startDate && endDate
          ? `Date Range: ${startDate} to ${endDate}`
          : "All-time company records"
      }
      onLogout={handleLogout}
      headerActions={
        <>
          <button
            type="button"
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 rounded-lg font-medium text-xs transition-colors shadow-2xs"
          >
            <DownloadIcon className="w-3.5 h-3.5 text-slate-500" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={() => setIsCreateUserOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-medium text-xs shadow-2xs transition-colors"
          >
            <UserPlusIcon className="w-3.5 h-3.5" />
            <span>Create User Account</span>
          </button>
        </>
      }
    >
      {/* KPI Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
        <KpiCard
          label="Total Leads Logged"
          value={stats.totalLeads}
          subtitle={`${stats.totalManagers} Managers • ${stats.totalAgents} Agents`}
        />
        <KpiCard
          label="Files Sent for Login"
          value={stats.totalLogins}
          subtitle="Dispatched across partner banks"
        />
        <KpiCard
          label="Total Login Volume"
          value={formatINR(stats.totalLoginAmount)}
          subtitle="Total loan value logged"
        />
        <KpiCard
          label="Disbursed Volume"
          value={formatINR(stats.totalDisbursedAmount)}
          subtitle="Sanctioned & disbursed value"
          variant="emerald"
          badge={`${stats.totalDisbursed} Cases • ${conversionRate}%`}
          className="col-span-2 lg:col-span-1"
        />
        <KpiCard
          label="Follow-ups Today"
          value={stats.todayFollowUps}
          subtitle="Pending client follow-ups"
          variant="amber"
        />
      </div>

      {/* Unified Single-Row Filter & Date Toolbar */}
      <DateRangeToolbar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onSearchSubmit={(e) => {
          e.preventDefault();
          setDebouncedSearch(searchQuery.trim());
        }}
        searchPlaceholder="Search client, phone, bank..."
        startDate={startDate}
        endDate={endDate}
        onStartDateChange={(val) => {
          setStartDate(val);
          setIsManualDateFilter(true);
        }}
        onEndDateChange={(val) => {
          setEndDate(val);
          setIsManualDateFilter(true);
        }}
        todayDate={todayDate}
        is7DaysActive={is7DaysActive}
        isCurrentMonthActive={isCurrentMonthActive}
        isSearchingAllByDefault={isSearchingAllByDefault}
        onPreset={handlePreset}
        hasExtraClear={
          locationFilter !== "all" ||
          selectedManagerId !== "all" ||
          selectedAgentId !== "all" ||
          searchQuery.trim().length > 0
        }
        onClearExtra={() => {
          setLocationFilter("all");
          setSelectedManagerId("all");
          setSelectedAgentId("all");
          setSearchQuery("");
          setDebouncedSearch("");
          setEodStatusFilter("all");
        }}
      >
        <select
          value={locationFilter}
          onChange={(e) => {
            setLocationFilter(e.target.value as "all" | BranchLocation);
            setSelectedManagerId("all");
            setSelectedAgentId("all");
          }}
          className="px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs font-medium text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
        >
          <option value="all">All Locations</option>
          <option value="Delhi">Delhi</option>
          <option value="Noida">Noida</option>
          <option value="Haridwar">Haridwar</option>

        </select>

        <select
          value={selectedManagerId}
          onChange={(e) => {
            setSelectedManagerId(e.target.value);
            setSelectedAgentId("all");
          }}
          className="px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs font-medium text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 max-w-[170px]"
        >
          <option value="all">All Managers</option>
          {filteredManagersList.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name} ({inferManagerLocation(m.name, m.location)})
            </option>
          ))}
        </select>

        {selectedAgentId !== "all" && (
          <button
            type="button"
            onClick={() => setSelectedAgentId("all")}
            className="px-2 py-1 rounded-md bg-indigo-50 border border-indigo-200 text-indigo-700 text-[11px] font-semibold hover:bg-indigo-100"
          >
            Agent Filtered ×
          </button>
        )}
      </DateRangeToolbar>

      {/* Active Workspace Tab Content */}
      {(activeTab === "leads" || activeTab === "disbursed") && (
        <AdminLeadsTable
          leads={displayedLeads}
          loading={loading}
          isDisbursedTab={activeTab === "disbursed"}
          copiedPhoneId={copiedPhoneId}
          onCopyPhone={handleCopyPhone}
          onViewLead={setSelectedLead}
        />
      )}

      {activeTab === "teams" && (
        <AdminTeamsTable
          teams={filteredManagersSummary}
          onFilterManager={(mgrId) => {
            setSelectedManagerId(mgrId);
            setSelectedAgentId("all");
            setActiveTab("leads");
          }}
        />
      )}

      {activeTab === "agents" && (
        <AdminAgentsTable
          agents={filteredAgentsSummary}
          eodStatusFilter={eodStatusFilter}
          onEodStatusFilterChange={setEodStatusFilter}
          eodCheckDate={eodCheckDate}
          todayDate={todayDate}
          onCheckTodayEod={() => {
            if (todayDate) {
              setStartDate(todayDate);
              setEndDate(todayDate);
              setIsManualDateFilter(true);
            }
          }}
          onDownloadComplianceExcel={handleDownloadComplianceExcel}
          onFilterAgent={(agentId) => {
            setSelectedAgentId(agentId);
            setActiveTab("leads");
          }}
        />
      )}

      {activeTab === "users" && (
        <AdminUsersTable
          users={filteredUsers}
          loading={!usersLoaded}
          onToggleUserStatus={handleToggleUserStatus}
          onToggleUserLocation={handleToggleUserLocation}
        />
      )}

      {/* Overlays */}
      <LeadDetailDrawer lead={selectedLead} onClose={() => setSelectedLead(null)} />
      <CreateUserModal
        isOpen={isCreateUserOpen}
        managers={managersList}
        onClose={() => setIsCreateUserOpen(false)}
        onUserCreated={() => {
          setUsersLoaded(false);
          setRefreshTrigger((prev) => prev + 1);
        }}
      />
    </DashboardShell>
  );
}
