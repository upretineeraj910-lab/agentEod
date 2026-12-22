import React from "react";

interface KpiCardProps {
  label: string;
  value: string | number;
  subtitle: string;
  badge?: string;
  variant?: "default" | "emerald" | "amber" | "blue";
  className?: string;
}

export default function KpiCard({
  label,
  value,
  subtitle,
  badge,
  variant = "default",
  className = "",
}: KpiCardProps) {
  const isEmerald = variant === "emerald";
  const valueColor =
    variant === "emerald"
      ? "text-emerald-900"
      : variant === "amber"
      ? "text-amber-600"
      : variant === "blue"
      ? "text-blue-700"
      : "text-slate-900";

  return (
    <div
      className={`p-3.5 rounded-xl border ${
        isEmerald
          ? "bg-emerald-50/70 border-emerald-200"
          : "bg-white border-slate-200"
      } ${className}`}
    >
      <div className="flex items-center justify-between gap-1">
        <span
          className={`text-[11px] font-semibold uppercase tracking-wider ${
            isEmerald ? "text-emerald-800" : "text-slate-500"
          }`}
        >
          {label}
        </span>
        {badge && (
          <span className="px-1.5 py-0.5 rounded-md bg-emerald-100 text-emerald-800 border border-emerald-200/80 text-[10px] font-semibold tabular-nums whitespace-nowrap">
            {badge}
          </span>
        )}
      </div>
      <p className={`text-xl sm:text-2xl font-bold mt-1 tabular-nums ${valueColor}`}>
        {value}
      </p>
      <span
        className={`text-[11px] mt-0.5 block ${
          isEmerald ? "text-emerald-700 font-medium" : "text-slate-500"
        }`}
      >
        {subtitle}
      </span>
    </div>
  );
}
