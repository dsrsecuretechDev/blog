import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth";

export async function POST(
  request: NextRequest,
  { params }: { params: { slug: string } }
) {
  try {
    const payload = getAuthUser(request);
    if (!payload) {
      return NextResponse.json({ error: "Unauthorized. Please login to bookmark posts." }, { status: 401 });
    }

    const { slug } = params;

    // Locate post
    const post = await prisma.post.findUnique({
      where: { slug },
      select: { id: true },
    });

    if (!post) {
      return NextResponse.json({ error: "Post not found." }, { status: 404 });
    }

    // Check if bookmark exists
    const existingBookmark = await prisma.bookmark.findUnique({
      where: {
        userId_postId: {
          userId: payload.userId,
          postId: post.id,
        },
      },
    });

    if (existingBookmark) {
      // Remove bookmark
      await prisma.bookmark.delete({
        where: {
          userId_postId: {
            userId: payload.userId,
            postId: post.id,
          },
        },
      });

      return NextResponse.json({ bookmarked: false, message: "Bookmark removed." });
    } else {
      // Add bookmark
      await prisma.bookmark.create({
        data: {
          userId: payload.userId,
          postId: post.id,
        },
      });

      return NextResponse.json({ bookmarked: true, message: "Post bookmarked." });
    }
  } catch (error) {
    console.error("❌ Bookmark POST API Error:", error);
    return NextResponse.json(
      { error: "Internal server error bookmarking post." },
      { status: 500 }
    );
  }
}
