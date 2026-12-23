"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import DashboardShell, { NavItem } from "@/components/layout/DashboardShell";
import KpiCard from "@/components/ui/KpiCard";
import StatusBadge from "@/components/ui/StatusBadge";
import DateRangeToolbar from "@/components/filters/DateRangeToolbar";
import {
  UsersIcon,
  PhoneIcon,
  BuildingIcon,
  CalendarIcon,
  ClockIcon,
  CheckCircleIcon,
  DownloadIcon,
  BarChartIcon,
} from "@/components/Icons";
import {
  formatINR,
  exportToCSV,
  getCurrentMonthRange,
  getLast7DaysRange,
  getTodayIST,
  normalizeBankName,
} from "@/lib/utils";
import { UserSession } from "@/types/eod";

interface AgentItem {
  id: string;
  name: string;
  email: string;
  phone?: string;
}

interface ManagerLeadItem {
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
  status: string;
  remarks: string;
  agent: {
    id: string;
    name: string;
    email?: string;
    phone?: string;
  } | null;
}

interface AgentSummary {
  agentId: string;
  agentName: string;
  agentPhone: string;
  leadsCount: number;
  loginsCount: number;
  loginAmount: number;
  disbursedCount: number;
  disbursedAmount: number;
}

type ManagerTab = "leads" | "disbursed" | "agents" | "followups";

export default function ManagerPage() {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<UserSession | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [activeTab, setActiveTab] = useState<ManagerTab>("leads");

  const [agents, setAgents] = useState<AgentItem[]>([]);
  const [leads, setLeads] = useState<ManagerLeadItem[]>([]);
  const [followUpLeads, setFollowUpLeads] = useState<ManagerLeadItem[]>([]);
  const [followUpLoadedKey, setFollowUpLoadedKey] = useState<string>("");
  const [agentSummaries, setAgentSummaries] = useState<AgentSummary[]>([]);
  const [todayDate, setTodayDate] = useState<string>("");

  const [stats, setStats] = useState({
    totalLeads: 0,
    totalLogins: 0,
    totalLoginAmount: 0,
    totalDisbursed: 0,
    totalDisbursedAmount: 0,
    todayFollowUps: 0,
    agentsCount: 0,
  });

  // Filters
  const [startDate, setStartDate] = useState<string>("");
  const [endDate, setEndDate] = useState<string>("");
  const [isManualDateFilter, setIsManualDateFilter] = useState<boolean>(false);
  const [monthRange, setMonthRange] = useState<{ start: string; end: string } | null>(null);
  const [sevenDaysRange, setSevenDaysRange] = useState<{ start: string; end: string } | null>(null);

  const [selectedAgentId, setSelectedAgentId] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [debouncedSearch, setDebouncedSearch] = useState<string>("");

  // Initialize calendar month range on client only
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

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Auth check
  useEffect(() => {
    async function checkAuth() {
      try {
        const res = await fetch("/api/auth/me");
        if (!res.ok) {
          router.push("/login");
          return;
        }
        const data = await res.json();
        if (data.user?.role !== "manager") {
          if (data.user?.role === "admin") router.push("/admin");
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

  // Fetch team agents once
  useEffect(() => {
    if (!currentUser) return;
    async function fetchAgents() {
      try {
        const res = await fetch("/api/manager/agents");
        const data = await res.json();
        if (res.ok) setAgents(data.agents || []);
      } catch (err) {
        console.error(err);
      }
    }
    fetchAgents();
  }, [currentUser]);

  const isSearchingAllByDefault =
    debouncedSearch.length > 0 && !isManualDateFilter;

  // Fetch team reports (full period set so KPIs & sidebar badges stay consistent across tabs)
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
        if (selectedAgentId !== "all") params.append("agentId", selectedAgentId);
        if (debouncedSearch) params.append("search", debouncedSearch);

        const res = await fetch(`/api/manager/reports?${params.toString()}`, {
          signal: controller.signal,
        });
        const data = await res.json();
        if (!controller.signal.aborted && res.ok) {
          setLeads(data.leads || []);
          setAgentSummaries(data.agentSummaries || []);
          if (data.today) setTodayDate(data.today);
          if (data.summary) {
            setStats({
              totalLeads: data.summary.totalLeads ?? 0,
              totalLogins: data.summary.totalLogins ?? 0,
              totalLoginAmount: data.summary.totalLoginAmount ?? 0,
              totalDisbursed: data.summary.totalDisbursed ?? 0,
              totalDisbursedAmount: data.summary.totalDisbursedAmount ?? 0,
              todayFollowUps: data.summary.todayFollowUps ?? 0,
              agentsCount: data.summary.teamSize ?? 0,
            });
          }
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
    selectedAgentId,
    debouncedSearch,
  ]);

  const followUpQueryKey = `${isSearchingAllByDefault ? "" : startDate}|${
    isSearchingAllByDefault ? "" : endDate
  }|${selectedAgentId}|${debouncedSearch}`;

  // Fetch follow-ups queue separately so KPI cards & badges aren't overwritten
  useEffect(() => {
    if (!currentUser || !monthRange || activeTab !== "followups") return;
    const controller = new AbortController();

    async function loadFollowUps() {
      try {
        const params = new URLSearchParams();
        if (!isSearchingAllByDefault) {
          if (startDate) params.append("startDate", startDate);
          if (endDate) params.append("endDate", endDate);
        }
        if (selectedAgentId !== "all") params.append("agentId", selectedAgentId);
        if (debouncedSearch) params.append("search", debouncedSearch);
        params.append("followUpOnly", "true");

        const res = await fetch(`/api/manager/reports?${params.toString()}`, {
          signal: controller.signal,
        });
        const data = await res.json();
        if (!controller.signal.aborted && res.ok) {
          setFollowUpLeads(data.leads || []);
        }
      } catch (err) {
        if ((err as Error).name !== "AbortError") console.error(err);
      } finally {
        if (!controller.signal.aborted) setFollowUpLoadedKey(followUpQueryKey);
      }
    }

    loadFollowUps();
    return () => controller.abort();
  }, [
    currentUser,
    monthRange,
    activeTab,
    startDate,
    endDate,
    isSearchingAllByDefault,
    selectedAgentId,
    debouncedSearch,
    followUpQueryKey,
  ]);

  const displayedLeads = useMemo(() => {
    if (activeTab === "disbursed") {
      return leads.filter((l) => l.isDisbursed || l.status === "Disbursed");
    }
    if (activeTab === "followups") {
      return followUpLeads;
    }
    return leads;
  }, [leads, followUpLeads, activeTab]);

  const isTableLoading =
    loading || (activeTab === "followups" && followUpLoadedKey !== followUpQueryKey);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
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
      Agent: l.agent?.name || "Agent",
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
    exportToCSV(dataToExport, `team-eod-report-${suffix}.csv`);
  };

  if (!currentUser) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-slate-500 text-sm font-medium">
          Loading Manager Dashboard...
        </div>
      </div>
    );
  }

  const is7DaysActive =
    !!sevenDaysRange &&
    startDate === sevenDaysRange.start &&
    endDate === sevenDaysRange.end;

  const isCurrentMonthActive =
    !!monthRange && startDate === monthRange.start && endDate === monthRange.end;

  const navItems: NavItem[] = [
    {
      id: "leads",
      label: "Team Pipeline",
      icon: <BarChartIcon className="w-4 h-4 shrink-0" />,
      count: stats.totalLeads,
    },
    {
      id: "disbursed",
      label: "Disbursed Deals",
      icon: <CheckCircleIcon className="w-4 h-4 shrink-0" />,
      count: stats.totalDisbursed,
    },
    {
      id: "agents",
      label: "Agent Performance",
      icon: <UsersIcon className="w-4 h-4 shrink-0" />,
      count: stats.agentsCount,
    },
    {
      id: "followups",
      label: "Follow-ups Queue",
      icon: <ClockIcon className="w-4 h-4 shrink-0" />,
      count: stats.todayFollowUps,
    },
  ];

  return (
    <DashboardShell
      user={currentUser}
      workspaceSubtitle="Team Lead Operations"
      navSectionLabel="Team View"
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={(id) => setActiveTab(id as ManagerTab)}
      pageTitle="Manager Team Oversight"
      pageSubtitle={
        isSearchingAllByDefault
          ? `Searching all history for "${debouncedSearch}"`
          : startDate && endDate
          ? `Date Range: ${startDate} to ${endDate} • ${stats.agentsCount} Agents`
          : `All-time team records • ${stats.agentsCount} Agents`
      }
      onLogout={handleLogout}
      headerActions={
        <button
          type="button"
          onClick={handleExportCSV}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 rounded-lg font-medium text-xs transition-colors shadow-2xs"
        >
          <DownloadIcon className="w-3.5 h-3.5 text-slate-500" />
          <span>Export Team CSV</span>
        </button>
      }
    >
      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <KpiCard
          label="Team Leads Logged"
          value={stats.totalLeads}
          subtitle={`${stats.agentsCount} Active Agents`}
        />
        <KpiCard
          label="Files Sent for Login"
          value={stats.totalLogins}
          subtitle={`${formatINR(stats.totalLoginAmount)} login volume`}
          variant="blue"
        />
        <KpiCard
          label="Disbursed Volume"
          value={formatINR(stats.totalDisbursedAmount)}
          subtitle="Sanctioned & disbursed"
          variant="emerald"
          badge={`${stats.totalDisbursed} Cases`}
        />
        <KpiCard
          label="Follow-ups Today"
          value={stats.todayFollowUps}
          subtitle="Team follow-ups due today"
          variant="amber"
        />
      </div>

      {/* Filter & Date Toolbar */}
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
        hasExtraClear={selectedAgentId !== "all" || searchQuery.trim().length > 0}
        onClearExtra={() => {
          setSelectedAgentId("all");
          setSearchQuery("");
          setDebouncedSearch("");
        }}
      >
        <select
          value={selectedAgentId}
          onChange={(e) => setSelectedAgentId(e.target.value)}
          className="px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs font-medium text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 max-w-[170px]"
        >
          <option value="all">All Team Agents</option>
          {agents.map((ag) => (
            <option key={ag.id} value={ag.id}>
              {ag.name}
            </option>
          ))}
        </select>
      </DateRangeToolbar>

      {/* Content */}
      {activeTab === "agents" ? (
        <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200">
            <h2 className="text-sm font-bold text-slate-900">
              Agent Performance Breakdown
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Click View Leads on any agent to inspect their submissions.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                  <th className="py-3 px-4">Agent Name</th>
                  <th className="py-3 px-4">Contact</th>
                  <th className="py-3 px-4 text-center">Leads</th>
                  <th className="py-3 px-4 text-center">Logins</th>
                  <th className="py-3 px-4 text-right">Login Volume</th>
                  <th className="py-3 px-4 text-center">Disbursed</th>
                  <th className="py-3 px-4 text-right">Disbursed Volume</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-xs text-slate-700">
                {agentSummaries.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-slate-500">
                      No agents assigned to your team yet.
                    </td>
                  </tr>
                ) : (
                  agentSummaries.map((ag) => (
                    <tr key={ag.agentId} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4 font-semibold text-slate-900">
                        {ag.agentName}
                      </td>
                      <td className="py-3 px-4 font-mono text-[11px] text-slate-500">
                        {ag.agentPhone || "—"}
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
                          onClick={() => {
                            setSelectedAgentId(ag.agentId);
                            setActiveTab("leads");
                          }}
                          className="px-2.5 py-1 rounded-lg border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 font-medium text-[11px] transition-colors"
                        >
                          View Leads
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Agent</th>
                  <th className="py-3 px-4">Client &amp; Contact</th>
                  <th className="py-3 px-4">Income &amp; Requirement</th>
                  <th className="py-3 px-4">Deal &amp; Bank Status</th>
                  <th className="py-3 px-4">Follow-up</th>
                  <th className="py-3 px-4">Remarks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-xs text-slate-700">
                {isTableLoading ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-slate-500">
                      Loading team pipeline records...
                    </td>
                  </tr>
                ) : displayedLeads.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-slate-500">
                      No records found matching current criteria.
                    </td>
                  </tr>
                ) : (
                  displayedLeads.map((lead) => {
                    const cleanBank = normalizeBankName(
                      lead.isDisbursed
                        ? lead.disbursedBank || lead.bankName
                        : lead.bankName
                    );
                    return (
                      <tr key={lead.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3.5 px-4 whitespace-nowrap font-semibold text-slate-900 tabular-nums">
                          {lead.date}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className="font-semibold text-slate-900">
                            {lead.agent?.name || "Agent"}
                          </div>
                          {lead.agent?.phone && (
                            <div className="text-[11px] font-mono text-slate-400">
                              {lead.agent.phone}
                            </div>
                          )}
                        </td>
                        <td className="py-3.5 px-4 max-w-[190px]">
                          <div className="font-semibold text-slate-900 truncate">
                            {lead.clientName}
                          </div>
                          <div className="text-[11px] font-mono text-slate-500 flex items-center gap-1 mt-0.5">
                            <PhoneIcon className="w-3 h-3 text-slate-400 shrink-0" />
                            <span>{lead.clientPhone}</span>
                          </div>
                          <div className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5 truncate">
                            <BuildingIcon className="w-3 h-3 text-slate-400 shrink-0" />
                            <span className="truncate">{lead.company}</span>
                          </div>
                        </td>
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
                        <td className="py-3.5 px-4">
                          {lead.isDisbursed || lead.status === "Disbursed" ? (
                            <div className="flex flex-col items-start gap-1">
                              <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold uppercase bg-emerald-50 text-emerald-700 border border-emerald-200">
                                {cleanBank !== "—" ? cleanBank : "DISBURSED"}
                              </span>
                              <span className="font-bold text-emerald-700 tabular-nums">
                                {formatINR(lead.disbursedAmount || lead.loginAmount)}
                              </span>
                            </div>
                          ) : lead.isSentForLogin || lead.status === "Sent For Login" ? (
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
                        <td
                          className="py-3.5 px-4 text-slate-600 max-w-[180px] truncate"
                          title={lead.remarks}
                        >
                          {lead.remarks || "—"}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
