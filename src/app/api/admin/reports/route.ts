import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser, getTodayDateString } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import Lead from "@/models/Lead";
import User from "@/models/User";
import { inferManagerLocation } from "@/lib/utils";

export async function GET(request: NextRequest) {
  try {
    const session = await getCurrentUser(request);
    if (!session || session.role !== "admin") {
      return NextResponse.json({ message: "Forbidden: Admin access only." }, { status: 403 });
    }

    await connectDB();
    const { searchParams } = new URL(request.url);
    const date = searchParams.get("date");
    const startDate = searchParams.get("startDate");
    const endDate = searchParams.get("endDate");
    const managerId = searchParams.get("managerId");
    const agentId = searchParams.get("agentId");
    const locationFilter = searchParams.get("location")?.trim();
    const search = searchParams.get("search")?.trim();
    const followUpOnly = searchParams.get("followUpOnly") === "true";
    const disbursedOnly = searchParams.get("disbursedOnly") === "true";

    const today = getTodayDateString();

    // Fetch all managers and agents in parallel
    const [rawManagers, rawAgents] = await Promise.all([
      User.find({ role: "manager" })
        .select("_id name email phone location isActive")
        .lean(),
      User.find({ role: "agent" })
        .select("_id name email phone managerId location isActive")
        .populate("managerId", "name email location")
        .lean(),
    ]);

    // Auto-sync manager locations in DB (Delhi for the 7 listed managers, Noida for others)
    const managersNeedingSync = rawManagers.filter(
      (m) => m.location !== inferManagerLocation(m.name, m.location)
    );
    if (managersNeedingSync.length > 0) {
      await User.bulkWrite(
        managersNeedingSync.map((m) => ({
          updateOne: {
            filter: { _id: m._id },
            update: { $set: { location: inferManagerLocation(m.name, m.location) } },
          },
        }))
      );
      const syncedDelhiManagerIds = managersNeedingSync
        .filter((m) => inferManagerLocation(m.name, m.location) === "Delhi")
        .map((m) => m._id);
      if (syncedDelhiManagerIds.length > 0) {
        await User.updateMany(
          { managerId: { $in: syncedDelhiManagerIds }, role: "agent" },
          { $set: { location: "Delhi" } }
        );
      }
    }

    const managersWithLocation = rawManagers.map((m) => ({
      ...m,
      resolvedLocation: inferManagerLocation(m.name, m.location),
    }));

    const allManagers = locationFilter
      ? managersWithLocation.filter(
          (m) => m.resolvedLocation.toLowerCase() === locationFilter.toLowerCase()
        )
      : managersWithLocation;

    const agentsWithLocation = rawAgents.map((a) => {
      const mgr = a.managerId as unknown as {
        _id?: { toString(): string };
        name?: string;
        location?: string;
      } | null;
      const resolvedLocation =
        a.location && a.location.trim() && a.location.trim() !== "Other"
          ? a.location.trim()
          : mgr?.name
          ? inferManagerLocation(mgr.name, mgr.location)
          : "Noida";
      return {
        ...a,
        resolvedLocation,
      };
    });

    const allAgents = locationFilter
      ? agentsWithLocation.filter(
          (a) => a.resolvedLocation.toLowerCase() === locationFilter.toLowerCase()
        )
      : agentsWithLocation;

    // Build lead query using $and so date range, location, tab filters, and search combine cleanly
    const andClauses: Record<string, unknown>[] = [];

    if (agentId) {
      andClauses.push({ agentId });
    } else if (managerId) {
      const teamAgentIds = allAgents
        .filter((a) => {
          const mId = (a.managerId as unknown as { _id?: { toString(): string } })?._id || a.managerId;
          return mId?.toString() === managerId;
        })
        .map((a) => a._id);

      andClauses.push({ agentId: { $in: teamAgentIds } });
    } else if (locationFilter) {
      andClauses.push({ agentId: { $in: allAgents.map((a) => a._id) } });
    }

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
      andClauses.push({ $or: [{ isDisbursed: true }, { status: "Disbursed" }] });
      if (dateFilter) {
        andClauses.push({ $or: [{ disbursedDate: dateFilter }, { date: dateFilter }] });
      }
    } else if (followUpOnly) {
      if (dateFilter) {
        andClauses.push({ followUpDate: dateFilter });
      } else {
        andClauses.push({ followUpDate: { $ne: null } });
      }
    } else if (dateFilter) {
      andClauses.push({
        $or: [{ date: dateFilter }, { lastActivityDate: dateFilter }],
      });
    }

    if (search) {
      andClauses.push({
        $or: [
          { clientName: { $regex: search, $options: "i" } },
          { clientPhone: { $regex: search, $options: "i" } },
          { company: { $regex: search, $options: "i" } },
          { requirement: { $regex: search, $options: "i" } },
          { bankName: { $regex: search, $options: "i" } },
          { disbursedBank: { $regex: search, $options: "i" } },
        ],
      });
    }

    const query =
      andClauses.length > 1
        ? { $and: andClauses }
        : andClauses.length === 1
        ? andClauses[0]
        : {};

    const leads = await Lead.find(query)
      .populate("agentId", "name email phone managerId")
      .populate("managerId", "name email")
      .sort({ date: -1, createdAt: -1 })
      .lean();

    let totalLeads = 0;
    let totalLogins = 0;
    let totalLoginAmount = 0;
    let totalDisbursed = 0;
    let totalDisbursedAmount = 0;
    let todayFollowUps = 0;

    // Structure Manager-wise aggregation
    const managerMap: Record<
      string,
      {
        managerId: string;
        managerName: string;
        managerEmail: string;
        location: string;
        teamCount: number;
        leadsCount: number;
        loginsCount: number;
        loginAmount: number;
        disbursedCount: number;
        disbursedAmount: number;
      }
    > = {};

    for (const m of allManagers) {
      const teamCount = allAgents.filter((a) => {
        const mId = (a.managerId as unknown as { _id?: { toString(): string } })?._id || a.managerId;
        return mId?.toString() === m._id.toString();
      }).length;

      managerMap[m._id.toString()] = {
        managerId: m._id.toString(),
        managerName: m.name,
        managerEmail: m.email,
        location: m.resolvedLocation,
        teamCount,
        leadsCount: 0,
        loginsCount: 0,
        loginAmount: 0,
        disbursedCount: 0,
        disbursedAmount: 0,
      };
    }

    // Structure Agent-wise aggregation
    const agentMap: Record<
      string,
      {
        agentId: string;
        agentName: string;
        agentEmail: string;
        agentPhone: string;
        managerName: string;
        location: string;
        leadsCount: number;
        loginsCount: number;
        loginAmount: number;
        disbursedCount: number;
        disbursedAmount: number;
      }
    > = {};

    for (const a of allAgents) {
      const mName = (a.managerId as unknown as { name?: string })?.name || "Unassigned";
      agentMap[a._id.toString()] = {
        agentId: a._id.toString(),
        agentName: a.name,
        agentEmail: a.email || "",
        agentPhone: a.phone || "",
        managerName: mName,
        location: a.resolvedLocation,
        leadsCount: 0,
        loginsCount: 0,
        loginAmount: 0,
        disbursedCount: 0,
        disbursedAmount: 0,
      };
    }

    for (const l of leads) {
      totalLeads += 1;
      const isLogin = Boolean(l.isSentForLogin);
      const amount = isLogin && l.loginAmount ? Number(l.loginAmount) : 0;
      const isDisbursed = Boolean(l.isDisbursed || l.status === "Disbursed");
      const disbAmount = isDisbursed && l.disbursedAmount ? Number(l.disbursedAmount) : isDisbursed && l.loginAmount ? Number(l.loginAmount) : 0;

      if (isLogin) {
        totalLogins += 1;
        totalLoginAmount += amount;
      }

      if (isDisbursed) {
        totalDisbursed += 1;
        totalDisbursedAmount += disbAmount;
      }

      if (l.followUpDate === today) {
        todayFollowUps += 1;
      }

      const agentObj = l.agentId as unknown as {
        _id?: { toString(): string };
        name?: string;
        managerId?: { toString(): string } | string;
      } | null;

      const aId = agentObj?._id?.toString();
      if (aId && agentMap[aId]) {
        agentMap[aId].leadsCount += 1;
        if (isLogin) {
          agentMap[aId].loginsCount += 1;
          agentMap[aId].loginAmount += amount;
        }
        if (isDisbursed) {
          agentMap[aId].disbursedCount += 1;
          agentMap[aId].disbursedAmount += disbAmount;
        }
      }

      // Manager attribution
      const managerObj = l.managerId as unknown as { _id?: { toString(): string }; name?: string } | null;
      const mId =
        managerObj?._id?.toString() ||
        agentObj?.managerId?.toString();

      if (mId && managerMap[mId]) {
        managerMap[mId].leadsCount += 1;
        if (isLogin) {
          managerMap[mId].loginsCount += 1;
          managerMap[mId].loginAmount += amount;
        }
        if (isDisbursed) {
          managerMap[mId].disbursedCount += 1;
          managerMap[mId].disbursedAmount += disbAmount;
        }
      }
    }

    return NextResponse.json({
      today,
      summary: {
        totalLeads,
        totalLogins,
        totalLoginAmount,
        totalDisbursed,
        totalDisbursedAmount,
        todayFollowUps,
        totalManagers: allManagers.length,
        totalAgents: allAgents.length,
      },
      managerTeams: Object.values(managerMap),
      agentPerformance: Object.values(agentMap),
      leads: leads.map((l) => {
        const agentData = l.agentId as unknown as {
          _id?: unknown;
          name?: string;
          phone?: string;
        } | null;
        const managerData = l.managerId as unknown as {
          _id?: unknown;
          name?: string;
        } | null;

        return {
          id: l._id.toString(),
          date: l.date,
          clientName: l.clientName,
          clientPhone: l.clientPhone,
          company: l.company,
          salary: l.salary,
          requirement: l.requirement,
          followUpDate: l.followUpDate || null,
          followUpTime: l.followUpTime || null,
          isSentForLogin: l.isSentForLogin,
          bankName: l.bankName || "",
          loginAmount: l.loginAmount || 0,
          isDisbursed: Boolean(l.isDisbursed || l.status === "Disbursed"),
          disbursedBank: l.disbursedBank || l.bankName || "",
          disbursedAmount: l.disbursedAmount || (l.status === "Disbursed" ? l.loginAmount : 0),
          disbursedDate: l.disbursedDate || null,
          status: l.status,
          remarks: l.remarks || "",
          agentName: agentData?.name || "Unknown Agent",
          managerName: managerData?.name || "Unassigned",
          createdAt: l.createdAt,
        };
      }),
    });
  } catch (error) {
    console.error("Admin reports error:", error);
    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 }
    );
  }
}
