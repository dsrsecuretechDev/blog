import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth";

export async function GET(request: NextRequest) {
  try {
    const payload = getAuthUser(request);
    if (!payload || payload.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden. Admin access required." }, { status: 403 });
    }

    // Parallel collections loading
    const [users, posts, comments] = await Promise.all([
      prisma.user.findMany({
        orderBy: { createdAt: "desc" },
        include: { profile: true, permissions: true },
      }),
      prisma.post.findMany({
        orderBy: { createdAt: "desc" },
        include: {
          author: { select: { name: true, email: true } },
          categories: true,
        },
      }),
      prisma.comment.findMany({
        orderBy: { createdAt: "desc" },
        include: {
          author: { select: { name: true } },
          post: { select: { title: true, slug: true } },
        },
      }),
    ]);

    return NextResponse.json({
      users,
      posts,
      comments,
    });
  } catch (error) {
    console.error("❌ Admin Moderation GET Error:", error);
    return NextResponse.json(
      { error: "Internal server error during moderation collection." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const payload = getAuthUser(request);
    if (!payload || payload.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden. Admin access required." }, { status: 403 });
    }

    const body = await request.json();
    const { targetUserId, newRole, permissionName, action } = body;

    // Handle dynamic permission adjustments
    if (permissionName) {
      if (!targetUserId || !action) {
        return NextResponse.json({ error: "Target User ID and action are required." }, { status: 400 });
      }

      if (!["grant", "revoke"].includes(action)) {
        return NextResponse.json({ error: "Invalid action value. Must be 'grant' or 'revoke'." }, { status: 400 });
      }

      if (action === "grant") {
        await prisma.userPermission.upsert({
          where: {
            userId_name: {
              userId: targetUserId,
              name: permissionName,
            },
          },
          update: {},
          create: {
            userId: targetUserId,
            name: permissionName,
          },
        });
      } else {
        await prisma.userPermission.deleteMany({
          where: {
            userId: targetUserId,
            name: permissionName,
          },
        });
      }

      const updatedUser = await prisma.user.findUnique({
        where: { id: targetUserId },
        include: { permissions: true },
      });

      return NextResponse.json({
        message: `Permission ${permissionName} successfully ${action === "grant" ? "granted" : "revoked"}.`,
        permissions: updatedUser?.permissions.map((p) => p.name) || [],
      });
    }

    // Handle standard role modifications
    if (!targetUserId || !newRole) {
      return NextResponse.json({ error: "Target User ID and new role are required." }, { status: 400 });
    }

    if (!["ADMIN", "AUTHOR", "USER"].includes(newRole)) {
      return NextResponse.json({ error: "Invalid role value." }, { status: 400 });
    }

    if (payload.userId === targetUserId) {
      return NextResponse.json({ error: "You cannot change your own role." }, { status: 400 });
    }

    const updatedUser = await prisma.user.update({
      where: { id: targetUserId },
      data: { role: newRole },
      include: { profile: true, permissions: true },
    });

    return NextResponse.json({
      message: `User role successfully updated to ${newRole}.`,
      user: {
        id: updatedUser.id,
        name: updatedUser.name,
        email: updatedUser.email,
        role: updatedUser.role,
        permissions: updatedUser.permissions.map((p) => p.name),
      },
    });
  } catch (error) {
    console.error("❌ Admin Moderation POST Error:", error);
    return NextResponse.json(
      { error: "Internal server error during moderation transaction." },
      { status: 500 }
    );
  }
}
