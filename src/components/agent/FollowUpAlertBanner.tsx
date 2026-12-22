"use client";

import React from "react";
import { TodayFollowUpItem } from "@/types/eod";
import { ClockIcon } from "@/components/Icons";

interface FollowUpAlertBannerProps {
  todayFollowUpsList: TodayFollowUpItem[];
  notificationPermission: NotificationPermission | "unsupported";
  onEnableNotifications: () => void;
  onViewFollowUps: () => void;
  onDismiss: () => void;
}

export default function FollowUpAlertBanner({
  todayFollowUpsList,
  notificationPermission,
  onEnableNotifications,
  onViewFollowUps,
  onDismiss,
}: FollowUpAlertBannerProps) {
  if (todayFollowUpsList.length === 0) return null;

  return (
    <div className="bg-amber-50 border border-amber-200 rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div className="flex items-start gap-2.5">
        <div className="p-1.5 rounded-lg bg-amber-100 text-amber-700 shrink-0 mt-0.5">
          <ClockIcon className="w-4 h-4" />
        </div>
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-bold text-amber-900">
              Today&apos;s Follow-up Reminder ({todayFollowUpsList.length}{" "}
              {todayFollowUpsList.length === 1 ? "client" : "clients"})
            </span>
          </div>
          <p className="text-[11px] text-amber-800 mt-0.5">
            {todayFollowUpsList
              .slice(0, 3)
              .map(
                (f) =>
                  `${f.clientName}${f.followUpTime ? ` (${f.followUpTime})` : ""}`
              )
              .join(", ")}
            {todayFollowUpsList.length > 3
              ? ` +${todayFollowUpsList.length - 3} more`
              : ""}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {notificationPermission === "default" && (
          <button
            type="button"
            onClick={onEnableNotifications}
            className="px-2.5 py-1.5 rounded-lg bg-white border border-amber-300 text-amber-900 hover:bg-amber-100 text-[11px] font-semibold transition-colors"
          >
            Enable Desktop Alerts
          </button>
        )}
        <button
          type="button"
          onClick={onViewFollowUps}
          className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-semibold transition-colors"
        >
          View Follow-ups
        </button>
        <button
          type="button"
          onClick={onDismiss}
          className="px-2 py-1.5 rounded-lg text-amber-700 hover:bg-amber-100 text-[11px] font-semibold transition-colors"
        >
          Dismiss
        </button>
      </div>
    </div>
  );
}
