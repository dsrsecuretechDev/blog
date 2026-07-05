import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth";

export async function GET(request: NextRequest) {
  try {
    const payload = getAuthUser(request);
    if (!payload) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    // Retrieve all bookmarks for this user
    const bookmarks = await prisma.bookmark.findMany({
      where: { userId: payload.userId },
      include: {
        post: {
          include: {
            author: {
              select: {
                id: true,
                name: true,
                profile: {
                  select: { avatarUrl: true },
                },
              },
            },
            categories: true,
            tags: true,
            _count: {
              select: { likes: true, comments: true },
            },
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    // Flatten to return post array
    const posts = bookmarks.map((b) => b.post);

    return NextResponse.json({ posts });
  } catch (error) {
    console.error("❌ Bookmarks GET Error:", error);
    return NextResponse.json(
      { error: "Internal server error fetching bookmarks." },
      { status: 500 }
    );
  }
}
