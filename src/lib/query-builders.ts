export interface LeadFilterOptions {
  date?: string | null;
  startDate?: string | null;
  endDate?: string | null;
  disbursedOnly?: boolean;
  followUpOnly?: boolean;
  search?: string | null;
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Builds MongoDB filter clauses for date range, pipeline flags, and search
 * without $or key collisions.
 */
export function buildLeadFilterClauses(
  options: LeadFilterOptions
): Record<string, unknown>[] {
  const { date, startDate, endDate, disbursedOnly, followUpOnly, search } = options;
  const clauses: Record<string, unknown>[] = [];

  let dateFilter: unknown = null;
  if (startDate && endDate) {
    dateFilter = startDate === endDate ? startDate : { $gte: startDate, $lte: endDate };
  } else if (startDate) {
    dateFilter = { $gte: startDate };
  } else if (endDate) {
    dateFilter = { $lte: endDate };
  } else if (date) {
    dateFilter = date;
  }

  if (disbursedOnly) {
    clauses.push({ $or: [{ isDisbursed: true }, { status: "Disbursed" }] });
    if (dateFilter) {
      clauses.push({ $or: [{ disbursedDate: dateFilter }, { date: dateFilter }] });
    }
  } else if (followUpOnly) {
    clauses.push({ followUpDate: dateFilter ?? { $ne: null } });
  } else if (dateFilter) {
    clauses.push({
      $or: [
        { date: dateFilter },
        { lastActivityDate: dateFilter },
        { disbursedDate: dateFilter },
      ],
    });
  }

  const cleanSearch = search?.trim();
  if (cleanSearch) {
    const safeSearch = escapeRegex(cleanSearch);
    clauses.push({
      $or: [
        { clientName: { $regex: safeSearch, $options: "i" } },
        { clientPhone: { $regex: safeSearch, $options: "i" } },
        { company: { $regex: safeSearch, $options: "i" } },
        { requirement: { $regex: safeSearch, $options: "i" } },
        { bankName: { $regex: safeSearch, $options: "i" } },
        { disbursedBank: { $regex: safeSearch, $options: "i" } },
      ],
    });
  }

  return clauses;
}

export function combineAndClauses(
  clauses: Record<string, unknown>[]
): Record<string, unknown> {
  if (clauses.length > 1) return { $and: clauses };
  if (clauses.length === 1) return clauses[0];
  return {};
}
