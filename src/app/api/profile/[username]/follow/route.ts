import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth";

export async function GET(
  request: NextRequest,
  { params }: { params: { username: string } }
) {
  try {
    const { username } = params;

    const followers = await prisma.follow.findMany({
      where: { followingId: username },
      include: {
        follower: {
          include: {
            profile: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    const following = await prisma.follow.findMany({
      where: { followerId: username },
      include: {
        following: {
          include: {
            profile: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    const formattedFollowers = followers.map((f) => ({
      id: f.follower.id,
      name: f.follower.name,
      email: f.follower.email,
      role: f.follower.role,
      avatarUrl: f.follower.profile?.avatarUrl,
      bio: f.follower.profile?.bio,
    }));

    const formattedFollowing = following.map((f) => ({
      id: f.following.id,
      name: f.following.name,
      email: f.following.email,
      role: f.following.role,
      avatarUrl: f.following.profile?.avatarUrl,
      bio: f.following.profile?.bio,
    }));

    return NextResponse.json({
      followers: formattedFollowers,
      following: formattedFollowing,
    });
  } catch (error) {
    console.error("❌ Follow list GET error:", error);
    return NextResponse.json(
      { error: "Internal server error fetching follow lists." },
      { status: 500 }
    );
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: { username: string } }
) {
  try {
    const payload = getAuthUser(request);
    if (!payload) {
      return NextResponse.json({ error: "Unauthorized. Please login to follow users." }, { status: 401 });
    }

    const { username } = params; // Target user's ID to follow

    if (payload.userId === username) {
      return NextResponse.json({ error: "You cannot follow yourself." }, { status: 400 });
    }

    // Check if target user exists
    const targetUser = await prisma.user.findUnique({
      where: { id: username },
    });

    if (!targetUser) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }

    // Check if already following
    const existingFollow = await prisma.follow.findUnique({
      where: {
        followerId_followingId: {
          followerId: payload.userId,
          followingId: username,
        },
      },
    });

    if (existingFollow) {
      // Unfollow
      await prisma.follow.delete({
        where: {
          followerId_followingId: {
            followerId: payload.userId,
            followingId: username,
          },
        },
      });

      return NextResponse.json({ following: false, message: "Unfollowed successfully." });
    } else {
      // Follow
      await prisma.follow.create({
        data: {
          followerId: payload.userId,
          followingId: username,
        },
      });

      // Send FOLLOW Notification to target user
      await prisma.notification.create({
        data: {
          userId: username,
          type: "FOLLOW",
          sourceId: payload.userId,
        },
      });

      return NextResponse.json({ following: true, message: "Followed successfully." });
    }
  } catch (error) {
    console.error("❌ Follow API error:", error);
    return NextResponse.json(
      { error: "Internal server error during follow interaction." },
      { status: 500 }
    );
  }
}
