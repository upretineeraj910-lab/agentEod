import type { BranchLocation } from "@/types/eod";

export const BRANCH_LOCATIONS: BranchLocation[] = ["Delhi", "Noida", "Haridwar"];

export function normalizeBranchLocation(value?: string | null): BranchLocation {
  const normalized = value?.trim().toLowerCase();
  if (normalized === "delhi") return "Delhi";
  if (normalized === "haridwar") return "Haridwar";
  return "Noida";
}

export function getNextBranchLocation(current: BranchLocation): BranchLocation {
  const idx = BRANCH_LOCATIONS.indexOf(current);
  return BRANCH_LOCATIONS[(idx + 1) % BRANCH_LOCATIONS.length];
}

export function getBranchBadgeClass(location?: string | null): string {
  const loc = normalizeBranchLocation(location);
  if (loc === "Delhi") {
    return "bg-indigo-50 text-indigo-700 border border-indigo-200";
  }
  if (loc === "Haridwar") {
    return "bg-amber-50 text-amber-700 border border-amber-200";
  }
  return "bg-teal-50 text-teal-700 border border-teal-200";
}

export const DELHI_MANAGER_PATTERNS = [
  /^kavita\s*j[ay]+la/i,
  /^priyanka(\s+singh)?$/i,
  /^krishan(\s+kumar)?\s+pandey/i,
  /^meenakshi\s+bisht/i,
  /^naina\s+singh/i,
  /^rajeev$/i,
  /^rambha\s+singh/i,
];

export function isDelhiManagerName(name: string): boolean {
  const normalized = name.trim();
  return DELHI_MANAGER_PATTERNS.some((pattern) => pattern.test(normalized));
}

export function inferManagerLocation(name: string, currentLocation?: string | null): string {
  if (isDelhiManagerName(name)) {
    return "Delhi";
  }
  if (currentLocation && currentLocation.trim() && currentLocation.trim() !== "Other") {
    return currentLocation.trim();
  }
  return "Noida";
}

export function getTodayIST(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

export function getLast7DaysRange(): { start: string; end: string } {
  const end = getTodayIST();
  const [year, month, day] = end.split("-").map(Number);
  const startDate = new Date(Date.UTC(year, month - 1, day - 6));
  return {
    start: startDate.toISOString().split("T")[0],
    end,
  };
}

export function getCurrentMonthRange(): { start: string; end: string } {
  const today = getTodayIST();
  const [year, monthNum] = today.split("-").map(Number);
  const month = String(monthNum).padStart(2, "0");
  const lastDay = new Date(Date.UTC(year, monthNum, 0)).getUTCDate();
  return {
    start: `${year}-${month}-01`,
    end: `${year}-${month}-${String(lastDay).padStart(2, "0")}`,
  };
}

export function normalizeBankName(raw?: string | null): string {
  if (!raw || !raw.trim()) return "Bank";
  const upper = raw.trim().toUpperCase().replace(/\s+/g, " ");

  const rules: Array<[RegExp, string]> = [
    [/^HDFC(\s+BAC?K|\s+LTD)?$/, "HDFC"],
    [/^ICICI(\s+BANK)?$/, "ICICI"],
    [/^AXIS(\s+BANK)?$/, "Axis"],
    [/^KOTAK(\s+MAHINDRA(\s+BANK)?)?$/, "Kotak"],
    [/^INCRE+D(\s+FIN.*)?$/, "InCred"],
    [/^PIR[AE]?MAL(\s+CAPITAL|\s+FIN.*)?$/, "Piramal"],
    [/^BAJAJ(\s+FINSERV|\s+FIN.*)?$/, "Bajaj"],
    [/^IDFC(\s+FIRST(\s+BANK)?)?$/, "IDFC"],
    [/^INDUSIND(\s+BANK)?$/, "IndusInd"],
    [/^YES(\s+BANK)?$/, "Yes Bank"],
    [/^SBI$|^STATE\s+BANK(\s+OF\s+INDIA)?$/, "SBI"],
    [/^TATA(\s+CAPITAL)?$/, "Tata Capital"],
    [/^ADITYA\s+BIRLA|^ABFL$/, "Aditya Birla"],
    [/^L\s*&\s*T|^LNT/, "L&T"],
    [/^CHOLA/, "Chola"],
    [/^POONAWALLA/, "Poonawalla"],
    [/^HERO(\s+FINCORP)?$/, "Hero FinCorp"],
    [/^SMFG|^FULLERTON/, "SMFG"],
  ];

  for (const [pattern, label] of rules) {
    if (pattern.test(upper)) return label;
  }

  return raw
    .trim()
    .split(/\s+/)
    .map((w) => (w.length <= 3 ? w.toUpperCase() : w[0].toUpperCase() + w.slice(1).toLowerCase()))
    .join(" ");
}

export function formatINR(val?: number | null): string {
  if (val === undefined || val === null || isNaN(val)) return "₹0";
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(val);
}

export function exportToCSV(
  data: Record<string, unknown>[],
  filename: string = "eod-report.csv"
) {
  if (!data || data.length === 0) {
    alert("No data available to export");
    return;
  }

  const headers = Object.keys(data[0]);
  const csvRows: string[] = [];

  // Add header row
  csvRows.push(headers.map((h) => `"${h}"`).join(","));

  // Add data rows
  for (const row of data) {
    const values = headers.map((header) => {
      const val = row[header];
      if (val === null || val === undefined) return '""';
      const escaped = String(val).replace(/"/g, '""');
      return `"${escaped}"`;
    });
    csvRows.push(values.join(","));
  }

  const csvString = "\uFEFF" + csvRows.join("\n");
  const blob = new Blob([csvString], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.setAttribute("href", url);
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
