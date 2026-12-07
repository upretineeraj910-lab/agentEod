import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import User from "@/models/User";
import { inferManagerLocation } from "@/lib/utils";

export async function GET(request: NextRequest) {
  try {
    const session = await getCurrentUser(request);
    if (!session || session.role !== "admin") {
      return NextResponse.json({ message: "Forbidden: Admin access only" }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const roleFilter = searchParams.get("role");

    await connectDB();

    const query: Record<string, unknown> = {};
    if (roleFilter && ["admin", "manager", "agent"].includes(roleFilter)) {
      query.role = roleFilter;
    }

    const users = await User.find(query)
      .select("-passwordHash -salt")
      .populate("managerId", "name email location")
      .sort({ createdAt: -1 })
      .lean();

    // Auto-sync manager locations in DB for the known Delhi managers
    const managersToSync = users.filter(
      (u) => u.role === "manager" && u.location !== inferManagerLocation(u.name, u.location)
    );
    if (managersToSync.length > 0) {
      await User.bulkWrite(
        managersToSync.map((m) => ({
          updateOne: {
            filter: { _id: m._id },
            update: { $set: { location: inferManagerLocation(m.name, m.location) } },
          },
        }))
      );
      const syncedDelhiManagerIds = managersToSync
        .filter((m) => inferManagerLocation(m.name, m.location) === "Delhi")
        .map((m) => m._id);
      if (syncedDelhiManagerIds.length > 0) {
        await User.updateMany(
          { managerId: { $in: syncedDelhiManagerIds }, role: "agent" },
          { $set: { location: "Delhi" } }
        );
      }
    }

    return NextResponse.json({
      users: users.map((u) => {
        const mgr = u.managerId as unknown as {
          _id?: { toString(): string };
          name?: string;
          email?: string;
          location?: string;
        } | null;

        const resolvedLocation =
          u.role === "manager"
            ? inferManagerLocation(u.name, u.location)
            : u.role === "agent"
            ? u.location || (mgr?.name ? inferManagerLocation(mgr.name, mgr.location) : "Other")
            : u.location || "Head Office";

        return {
          id: u._id.toString(),
          name: u.name,
          email: u.email,
          phone: u.phone || "",
          location: resolvedLocation,
          password: u.password || "(raw password not set)", // Raw plain text password visible to Admin
          role: u.role,
          isActive: u.isActive,
          manager: mgr
            ? {
                id: mgr._id?.toString(),
                name: mgr.name || "",
                email: mgr.email || "",
                location: mgr.name ? inferManagerLocation(mgr.name, mgr.location) : "Other",
              }
            : null,
          createdAt: u.createdAt,
        };
      }),
    });
  } catch (error) {
    console.error("Admin get users error:", error);
    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getCurrentUser(request);
    if (!session || session.role !== "admin") {
      return NextResponse.json({ message: "Forbidden: Admin access only" }, { status: 403 });
    }

    const body = await request.json();
    const { name, email, password, role, managerId, phone, location } = body;

    if (!name || !email || !password || !role) {
      return NextResponse.json(
        { message: "Name, email, password, and role are required" },
        { status: 400 }
      );
    }

    if (!["admin", "manager", "agent"].includes(role)) {
      return NextResponse.json(
        { message: "Invalid role specified" },
        { status: 400 }
      );
    }

    await connectDB();

    // Check if email already exists
    const normalizedEmail = email.toLowerCase().trim();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return NextResponse.json(
        { message: "A user with this email already exists" },
        { status: 400 }
      );
    }

    // If role is agent, validate managerId and inherit manager's location
    let validManagerId = null;
    let resolvedLocation = location ? String(location).trim() : "";
    if (role === "agent") {
      if (!managerId) {
        return NextResponse.json(
          { message: "An agent must be assigned to a Manager. Please select a manager." },
          { status: 400 }
        );
      }
      const manager = await User.findOne({ _id: managerId, role: "manager" });
      if (!manager) {
        return NextResponse.json(
          { message: "Specified manager does not exist or is not a manager" },
          { status: 400 }
        );
      }
      validManagerId = manager._id;
      if (!resolvedLocation) {
        resolvedLocation = inferManagerLocation(manager.name, manager.location);
      }
    } else if (role === "manager") {
      resolvedLocation = inferManagerLocation(name, resolvedLocation);
    }

    // Save RAW password directly without any salt or hashing
    const newUser = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: password.trim(), // Raw plain text password
      role,
      managerId: validManagerId,
      phone: phone ? phone.trim() : "",
      location: resolvedLocation,
      isActive: true,
    });

    return NextResponse.json(
      {
        message: `${role.toUpperCase()} account created successfully`,
        user: {
          id: newUser._id.toString(),
          name: newUser.name,
          email: newUser.email,
          password: newUser.password,
          role: newUser.role,
          location: newUser.location,
          managerId: validManagerId ? validManagerId.toString() : null,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Admin create user error:", error);
    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const session = await getCurrentUser(request);
    if (!session || session.role !== "admin") {
      return NextResponse.json({ message: "Forbidden: Admin access only" }, { status: 403 });
    }

    const body = await request.json();
    const { userId, location } = body;

    if (!userId || !location) {
      return NextResponse.json(
        { message: "userId and location are required" },
        { status: 400 }
      );
    }

    await connectDB();
    const cleanLocation = String(location).trim();
    const updated = await User.findByIdAndUpdate(
      userId,
      { $set: { location: cleanLocation } },
      { new: true }
    );

    if (!updated) {
      return NextResponse.json({ message: "User not found" }, { status: 404 });
    }

    if (updated.role === "manager") {
      await User.updateMany(
        { managerId: updated._id, role: "agent" },
        { $set: { location: cleanLocation } }
      );
    }

    return NextResponse.json({
      message: "Location updated successfully",
      location: cleanLocation,
    });
  } catch (error) {
    console.error("Admin update user location error:", error);
    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 }
    );
  }
}
