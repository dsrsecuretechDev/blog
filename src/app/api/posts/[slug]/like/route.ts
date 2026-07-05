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
      return NextResponse.json({ error: "Unauthorized. Please login to like posts." }, { status: 401 });
    }

    const { slug } = params;

    // Locate post
    const post = await prisma.post.findUnique({
      where: { slug },
      select: { id: true, authorId: true },
    });

    if (!post) {
      return NextResponse.json({ error: "Post not found." }, { status: 404 });
    }

    // Check if like exists
    const existingLike = await prisma.like.findUnique({
      where: {
        userId_postId: {
          userId: payload.userId,
          postId: post.id,
        },
      },
    });

    if (existingLike) {
      // Unlike post
      await prisma.like.delete({
        where: {
          userId_postId: {
            userId: payload.userId,
            postId: post.id,
          },
        },
      });

      return NextResponse.json({ liked: false, message: "Post unliked successfully." });
    } else {
      // Like post
      await prisma.like.create({
        data: {
          userId: payload.userId,
          postId: post.id,
        },
      });

      // Spawn a notification if liking someone else's post
      if (post.authorId !== payload.userId) {
        await prisma.notification.create({
          data: {
            userId: post.authorId,
            type: "LIKE",
            sourceId: payload.userId,
            postId: post.id,
          },
        });
      }

      return NextResponse.json({ liked: true, message: "Post liked successfully." });
    }
  } catch (error) {
    console.error("❌ Like POST API Error:", error);
    return NextResponse.json(
      { error: "Internal server error liking post." },
      { status: 500 }
    );
  }
}
