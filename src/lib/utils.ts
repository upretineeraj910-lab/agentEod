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

export function getCurrentMonthRange(): { start: string; end: string } {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const lastDay = new Date(year, now.getMonth() + 1, 0).getDate();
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
