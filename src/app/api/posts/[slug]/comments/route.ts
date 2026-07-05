import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth";

export async function GET(
  request: NextRequest,
  { params }: { params: { slug: string } }
) {
  try {
    const { slug } = params;

    const post = await prisma.post.findUnique({
      where: { slug },
      select: { id: true },
    });

    if (!post) {
      return NextResponse.json({ error: "Post not found." }, { status: 404 });
    }

    // Retrieve hierarchical comment tree (Top-level comments + nested replies)
    const comments = await prisma.comment.findMany({
      where: {
        postId: post.id,
        parentId: null, // Only fetch parent comments first
      },
      orderBy: {
        createdAt: "desc",
      },
      include: {
        author: {
          select: {
            id: true,
            name: true,
            profile: {
              select: {
                avatarUrl: true,
              },
            },
          },
        },
        replies: {
          orderBy: {
            createdAt: "asc",
          },
          include: {
            author: {
              select: {
                id: true,
                name: true,
                profile: {
                  select: {
                    avatarUrl: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    return NextResponse.json({ comments });
  } catch (error) {
    console.error("❌ Comments GET API Error:", error);
    return NextResponse.json(
      { error: "Internal server error fetching comments." },
      { status: 500 }
    );
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: { slug: string } }
) {
  try {
    const payload = getAuthUser(request);
    if (!payload) {
      return NextResponse.json({ error: "Unauthorized. Please log in." }, { status: 401 });
    }

    const { slug } = params;
    const body = await request.json();
    const { content, parentId } = body;

    if (!content || content.trim().length === 0) {
      return NextResponse.json({ error: "Comment content cannot be empty." }, { status: 400 });
    }

    const post = await prisma.post.findUnique({
      where: { slug },
      select: { id: true, authorId: true },
    });

    if (!post) {
      return NextResponse.json({ error: "Post not found." }, { status: 404 });
    }

    // Insert comment
    const newComment = await prisma.comment.create({
      data: {
        postId: post.id,
        authorId: payload.userId,
        content,
        parentId: parentId || null,
      },
      include: {
        author: {
          select: {
            id: true,
            name: true,
            profile: {
              select: {
                avatarUrl: true,
              },
            },
          },
        },
      },
    });

    // Handle notifications
    if (parentId) {
      // It's a reply: notify the original comment's author (if it's not the user replying to themselves)
      const parentComment = await prisma.comment.findUnique({
        where: { id: parentId },
        select: { authorId: true },
      });
      if (parentComment && parentComment.authorId !== payload.userId) {
        await prisma.notification.create({
          data: {
            userId: parentComment.authorId,
            type: "COMMENT",
            sourceId: payload.userId,
            postId: post.id,
            commentId: newComment.id,
          },
        });
      }
    } else {
      // It's a top-level comment: notify post author (if it's not the author commenting on their own post)
      if (post.authorId !== payload.userId) {
        await prisma.notification.create({
          data: {
            userId: post.authorId,
            type: "COMMENT",
            sourceId: payload.userId,
            postId: post.id,
            commentId: newComment.id,
          },
        });
      }
    }

    return NextResponse.json({
      message: "Comment posted successfully.",
      comment: newComment,
    }, { status: 201 });
  } catch (error) {
    console.error("❌ Comment POST API Error:", error);
    return NextResponse.json(
      { error: "Internal server error posting comment." },
      { status: 500 }
    );
  }
}
