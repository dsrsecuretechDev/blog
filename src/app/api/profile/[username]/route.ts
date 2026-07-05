import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth";

export async function GET(
  request: NextRequest,
  { params }: { params: { username: string } }
) {
  try {
    const { username } = params; // Acts as User ID in our beautiful database structure

    const user = await prisma.user.findUnique({
      where: { id: username },
      include: {
        profile: true,
        posts: {
          where: { published: true },
          orderBy: { createdAt: "desc" },
          include: {
            categories: true,
            tags: true,
            _count: {
              select: { likes: true, comments: true },
            },
          },
        },
        _count: {
          select: {
            followers: true,
            following: true,
          },
        },
      },
    });

    if (!user) {
      return NextResponse.json({ error: "Profile not found." }, { status: 404 });
    }

    // Hide password hashes
    const safeUser = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      profile: user.profile,
      posts: user.posts,
      followersCount: user._count.followers,
      followingCount: user._count.following,
    };

    return NextResponse.json({ user: safeUser });
  } catch (error) {
    console.error("❌ Profile GET Error:", error);
    return NextResponse.json(
      { error: "Internal server error fetching profile." },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: { username: string } }
) {
  try {
    const payload = getAuthUser(request);
    if (!payload) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const { username } = params; // Acts as User ID

    // Security check: must edit own profile or be ADMIN
    if (payload.userId !== username && payload.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden. Access denied." }, { status: 403 });
    }

    const body = await request.json();
    const { name, bio, avatarUrl, twitter, github, website } = body;

    // Update User Name
    if (name) {
      await prisma.user.update({
        where: { id: username },
        data: { name },
      });
    }

    // Update or Create Profile details
    const updatedProfile = await prisma.profile.upsert({
      where: { userId: username },
      update: {
        bio,
        avatarUrl,
        twitter,
        github,
        website,
      },
      create: {
        userId: username,
        bio,
        avatarUrl,
        twitter,
        github,
        website,
      },
    });

    // Fetch refreshed complete object
    const user = await prisma.user.findUnique({
      where: { id: username },
      include: { profile: true },
    });

    return NextResponse.json({
      message: "Profile updated successfully.",
      user: {
        id: user?.id,
        name: user?.name,
        email: user?.email,
        role: user?.role,
        profile: user?.profile,
      },
    });
  } catch (error) {
    console.error("❌ Profile PUT Error:", error);
    return NextResponse.json(
      { error: "Internal server error updating profile." },
      { status: 500 }
    );
  }
}
