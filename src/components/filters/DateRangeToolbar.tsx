"use client";

import React from "react";
import { SearchIcon } from "@/components/Icons";

interface DateRangeToolbarProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onSearchSubmit: (e: React.FormEvent) => void;
  searchPlaceholder?: string;
  startDate: string;
  endDate: string;
  onStartDateChange: (value: string) => void;
  onEndDateChange: (value: string) => void;
  todayDate: string;
  is7DaysActive?: boolean;
  isCurrentMonthActive: boolean;
  isSearchingAllByDefault: boolean;
  onPreset: (preset: "today" | "7days" | "month" | "all") => void;
  onClearExtra?: () => void;
  hasExtraClear?: boolean;
  children?: React.ReactNode;
}

export default function DateRangeToolbar({
  searchQuery,
  onSearchChange,
  onSearchSubmit,
  searchPlaceholder = "Search client, phone, bank...",
  startDate,
  endDate,
  onStartDateChange,
  onEndDateChange,
  todayDate,
  is7DaysActive = false,
  isCurrentMonthActive,
  isSearchingAllByDefault,
  onPreset,
  onClearExtra,
  hasExtraClear = false,
  children,
}: DateRangeToolbarProps) {
  return (
    <section className="bg-white rounded-xl border border-slate-200 p-3">
      <div className="flex flex-wrap items-center gap-2.5">
        <form onSubmit={onSearchSubmit} className="relative flex-1 min-w-[200px]">
          <SearchIcon className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder={searchPlaceholder}
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="w-full pl-8 pr-3 py-1.5 border border-slate-200 rounded-lg text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 bg-slate-50/50"
          />
        </form>

        {children}

        {/* Date Range Inputs */}
        <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 px-2 py-1 rounded-lg">
          <span className="text-[11px] font-medium text-slate-500">From</span>
          <input
            type="date"
            value={startDate}
            onChange={(e) => onStartDateChange(e.target.value)}
            className="bg-transparent text-xs font-medium text-slate-800 focus:outline-none tabular-nums"
          />
          <span className="text-[11px] font-medium text-slate-400">–</span>
          <span className="text-[11px] font-medium text-slate-500">To</span>
          <input
            type="date"
            value={endDate}
            onChange={(e) => onEndDateChange(e.target.value)}
            className="bg-transparent text-xs font-medium text-slate-800 focus:outline-none tabular-nums"
          />
        </div>

        {/* Quick Filter Pills */}
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onPreset("today")}
            className={`px-2.5 py-1 rounded-md text-xs font-medium transition ${
              Boolean(todayDate) &&
              startDate === todayDate &&
              endDate === todayDate &&
              !isSearchingAllByDefault
                ? "bg-indigo-600 text-white"
                : "bg-slate-100 hover:bg-slate-200 text-slate-700"
            }`}
          >
            Today
          </button>
          <button
            type="button"
            onClick={() => onPreset("7days")}
            className={`px-2.5 py-1 rounded-md text-xs font-medium transition ${
              is7DaysActive && !isSearchingAllByDefault
                ? "bg-indigo-600 text-white"
                : "bg-slate-100 hover:bg-slate-200 text-slate-700"
            }`}
          >
            7D
          </button>
          <button
            type="button"
            onClick={() => onPreset("month")}
            className={`px-2.5 py-1 rounded-md text-xs font-medium transition ${
              isCurrentMonthActive && !isSearchingAllByDefault
                ? "bg-indigo-600 text-white"
                : "bg-slate-100 hover:bg-slate-200 text-slate-700"
            }`}
          >
            This Month
          </button>
          {(startDate || endDate || hasExtraClear) && (
            <button
              type="button"
              onClick={() => {
                onPreset("all");
                onClearExtra?.();
              }}
              className="px-2.5 py-1 rounded-md text-xs font-medium bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200/70 transition"
            >
              Clear
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
