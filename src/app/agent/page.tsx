"use client";

import React, {
  useState,
  useEffect,
  useRef,
  useSyncExternalStore,
} from "react";
import { useRouter } from "next/navigation";
import DashboardShell, { NavItem } from "@/components/layout/DashboardShell";
import KpiCard from "@/components/ui/KpiCard";
import DateRangeToolbar from "@/components/filters/DateRangeToolbar";
import FollowUpAlertBanner from "@/components/agent/FollowUpAlertBanner";
import AgentLeadsTable from "@/components/agent/AgentLeadsTable";
import LeadFormModal from "@/components/agent/LeadFormModal";
import {
  BarChartIcon,
  CheckCircleIcon,
  ClockIcon,
  PlusIcon,
} from "@/components/Icons";
import {
  formatINR,
  getCurrentMonthRange,
  getLast7DaysRange,
  getTodayIST,
} from "@/lib/utils";
import {
  UserSession,
  LeadRecord,
  TodayFollowUpItem,
} from "@/types/eod";

type AgentTab = "all" | "disbursed" | "followups";

function subscribePermission(callback: () => void) {
  window.addEventListener("focus", callback);
  return () => window.removeEventListener("focus", callback);
}

function getPermissionSnapshot(): NotificationPermission | "unsupported" {
  if (typeof window === "undefined" || !("Notification" in window)) {
    return "unsupported";
  }
  return Notification.permission;
}

function getServerPermissionSnapshot(): NotificationPermission | "unsupported" {
  return "unsupported";
}

export default function AgentPage() {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<UserSession | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [activeTab, setActiveTab] = useState<AgentTab>("all");

  const [leads, setLeads] = useState<LeadRecord[]>([]);
  const [followUpLeads, setFollowUpLeads] = useState<LeadRecord[]>([]);
  const [followUpLoadedKey, setFollowUpLoadedKey] = useState<string>("");
  const [todayDate, setTodayDate] = useState<string>("");
  const [todayFollowUpsList, setTodayFollowUpsList] = useState<TodayFollowUpItem[]>([]);
  const [dismissedFollowUpBanner, setDismissedFollowUpBanner] = useState<boolean>(false);

  const [stats, setStats] = useState({
    totalLeads: 0,
    totalLogins: 0,
    totalLoginAmount: 0,
    totalDisbursed: 0,
    totalDisbursedAmount: 0,
    todayFollowUps: 0,
  });

  // Filters
  const [startDate, setStartDate] = useState<string>("");
  const [endDate, setEndDate] = useState<string>("");
  const [isManualDateFilter, setIsManualDateFilter] = useState<boolean>(false);
  const [monthRange, setMonthRange] = useState<{ start: string; end: string } | null>(null);
  const [sevenDaysRange, setSevenDaysRange] = useState<{ start: string; end: string } | null>(null);

  const [searchQuery, setSearchQuery] = useState<string>("");
  const [debouncedSearch, setDebouncedSearch] = useState<string>("");
  const [refreshTrigger, setRefreshTrigger] = useState<number>(0);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [editingLead, setEditingLead] = useState<LeadRecord | null>(null);

  const notificationPermission = useSyncExternalStore(
    subscribePermission,
    getPermissionSnapshot,
    getServerPermissionSnapshot
  );
  const pushedNotificationRef = useRef<boolean>(false);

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
        if (data.user?.role !== "agent") {
          if (data.user?.role === "admin") router.push("/admin");
          else if (data.user?.role === "manager") router.push("/manager");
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

  // Fetch Leads (full period set so KPIs & sidebar badges stay consistent across tabs)
  useEffect(() => {
    if (!currentUser || !monthRange) return;
    const controller = new AbortController();

    async function loadLeads() {
      try {
        const params = new URLSearchParams();
        if (!isSearchingAllByDefault) {
          if (startDate) params.append("startDate", startDate);
          if (endDate) params.append("endDate", endDate);
        }
        if (debouncedSearch) params.append("search", debouncedSearch);

        const res = await fetch(`/api/agent/leads?${params.toString()}`, {
          signal: controller.signal,
        });
        const data = await res.json();
        if (!controller.signal.aborted && res.ok) {
          setLeads(data.leads || []);
          if (data.today) setTodayDate(data.today);
          if (data.viewStats || data.stats) {
            setStats({
              totalLeads: data.viewStats?.totalLeads ?? data.stats?.totalLeadsToday ?? 0,
              totalLogins: data.viewStats?.totalLogins ?? data.stats?.totalLoginsToday ?? 0,
              totalLoginAmount:
                data.viewStats?.totalLoginAmount ?? data.stats?.totalLoginAmountToday ?? 0,
              totalDisbursed:
                data.viewStats?.totalDisbursed ?? data.stats?.totalDisbursedToday ?? 0,
              totalDisbursedAmount:
                data.viewStats?.totalDisbursedAmount ??
                data.stats?.totalDisbursedAmountToday ??
                0,
              todayFollowUps: data.stats?.todayFollowUps ?? 0,
            });
          }
          if (data.todayFollowUpLeads) {
            setTodayFollowUpsList(data.todayFollowUpLeads);
          }
        }
      } catch (err) {
        if ((err as Error).name !== "AbortError") console.error(err);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    loadLeads();
    return () => controller.abort();
  }, [
    currentUser,
    monthRange,
    startDate,
    endDate,
    isSearchingAllByDefault,
    debouncedSearch,
    refreshTrigger,
  ]);

  const followUpQueryKey = `${isSearchingAllByDefault ? "" : startDate}|${
    isSearchingAllByDefault ? "" : endDate
  }|${debouncedSearch}|${refreshTrigger}`;

  // Fetch Follow-ups Queue separately so KPIs & sidebar badges stay consistent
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
        if (debouncedSearch) params.append("search", debouncedSearch);
        params.append("followUpOnly", "true");

        const res = await fetch(`/api/agent/leads?${params.toString()}`, {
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
    debouncedSearch,
    refreshTrigger,
    followUpQueryKey,
  ]);

  // Browser Push Notification for today's follow-ups
  useEffect(() => {
    if (
      pushedNotificationRef.current ||
      todayFollowUpsList.length === 0 ||
      notificationPermission !== "granted"
    ) {
      return;
    }

    pushedNotificationRef.current = true;
    const previewNames = todayFollowUpsList
      .slice(0, 3)
      .map((f) => `${f.clientName}${f.followUpTime ? ` (${f.followUpTime})` : ""}`)
      .join(", ");

    try {
      new Notification(
        `EOD Follow-up Reminder (${todayFollowUpsList.length} due today)`,
        { body: previewNames }
      );
    } catch {
      // Ignore Notification constructor errors in restricted environments
    }
  }, [todayFollowUpsList, notificationPermission]);

  const handleEnableNotifications = async () => {
    if (typeof window !== "undefined" && "Notification" in window) {
      await Notification.requestPermission();
    }
  };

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

  if (!currentUser) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-slate-500 text-sm font-medium">
          Loading Agent Workspace...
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

  const displayedLeads =
    activeTab === "disbursed"
      ? leads.filter((l) => l.isDisbursed || l.status === "Disbursed")
      : activeTab === "followups"
      ? followUpLeads
      : leads;

  const isTableLoading =
    loading || (activeTab === "followups" && followUpLoadedKey !== followUpQueryKey);

  const navItems: NavItem[] = [
    {
      id: "all",
      label: "All Leads",
      icon: <BarChartIcon className="w-4 h-4 shrink-0" />,
      count: stats.totalLeads,
    },
    {
      id: "disbursed",
      label: "Disbursed Cases",
      icon: <CheckCircleIcon className="w-4 h-4 shrink-0" />,
      count: stats.totalDisbursed,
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
      workspaceSubtitle="Agent Sales & EOD"
      navSectionLabel="Pipeline"
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={(id) => setActiveTab(id as AgentTab)}
      pageTitle="Daily Sales & EOD Pipeline"
      pageSubtitle={
        isSearchingAllByDefault
          ? `Searching all history for "${debouncedSearch}"`
          : startDate && endDate
          ? `Date Range: ${startDate} to ${endDate}${
              currentUser.manager?.name ? ` • TL: ${currentUser.manager.name}` : ""
            }`
          : "All-time personal leads"
      }
      onLogout={handleLogout}
      headerActions={
        <button
          type="button"
          onClick={() => {
            setEditingLead(null);
            setIsModalOpen(true);
          }}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-medium text-xs shadow-2xs transition-colors"
        >
          <PlusIcon className="w-3.5 h-3.5" />
          <span>Add Daily EOD</span>
        </button>
      }
    >
      {/* Follow-up Reminder Banner */}
      {!dismissedFollowUpBanner && (
        <FollowUpAlertBanner
          todayFollowUpsList={todayFollowUpsList}
          notificationPermission={notificationPermission}
          onEnableNotifications={handleEnableNotifications}
          onViewFollowUps={() => setActiveTab("followups")}
          onDismiss={() => setDismissedFollowUpBanner(true)}
        />
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <KpiCard
          label="Total Leads Logged"
          value={stats.totalLeads}
          subtitle="Entries in selected period"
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
          subtitle="Scheduled for today"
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
        hasExtraClear={searchQuery.trim().length > 0}
        onClearExtra={() => {
          setSearchQuery("");
          setDebouncedSearch("");
        }}
      />

      {/* Leads Table */}
      <AgentLeadsTable
        leads={displayedLeads}
        loading={isTableLoading}
        todayDate={todayDate}
        onEdit={(lead) => {
          setEditingLead(lead);
          setIsModalOpen(true);
        }}
      />

      {/* Add / Edit Modal */}
      {isModalOpen && (
        <LeadFormModal
          key={editingLead?.id ?? "new"}
          editingLead={editingLead}
          todayDate={todayDate}
          managerName={currentUser.manager?.name}
          onClose={() => setIsModalOpen(false)}
          onSaved={() => setRefreshTrigger((prev) => prev + 1)}
        />
      )}
    </DashboardShell>
  );
}
