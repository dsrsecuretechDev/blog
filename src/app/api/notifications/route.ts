import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth";

export async function GET(request: NextRequest) {
  try {
    const payload = getAuthUser(request);
    if (!payload) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const notifications = await prisma.notification.findMany({
      where: { userId: payload.userId },
      orderBy: { createdAt: "desc" },
      include: {
        source: {
          select: {
            id: true,
            name: true,
            profile: { select: { avatarUrl: true } },
          },
        },
        post: {
          select: {
            title: true,
            slug: true,
          },
        },
        comment: {
          select: {
            content: true,
          },
        },
      },
    });

    return NextResponse.json({ notifications });
  } catch (error) {
    console.error("❌ Notifications GET error:", error);
    return NextResponse.json(
      { error: "Internal server error fetching notifications." },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const payload = getAuthUser(request);
    if (!payload) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const body = await request.json();
    const { notificationId } = body;

    if (notificationId) {
      // Mark specific notification as read
      await prisma.notification.update({
        where: { id: notificationId, userId: payload.userId },
        data: { isRead: true },
      });
    } else {
      // Mark ALL notifications as read
      await prisma.notification.updateMany({
        where: { userId: payload.userId, isRead: false },
        data: { isRead: true },
      });
    }

    return NextResponse.json({ message: "Notifications updated successfully." });
  } catch (error) {
    console.error("❌ Notifications PUT error:", error);
    return NextResponse.json(
      { error: "Internal server error updating notifications." },
      { status: 500 }
    );
  }
}
