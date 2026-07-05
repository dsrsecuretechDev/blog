import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth";
import { calculateReadingTime } from "@/lib/readingTime";

export async function GET(
  request: NextRequest,
  { params }: { params: { slug: string } }
) {
  try {
    const { slug } = params;

    // 1. Atomically increment view count
    const postToUpdate = await prisma.post.findUnique({
      where: { slug },
      select: { id: true },
    });

    if (!postToUpdate) {
      return NextResponse.json({ error: "Post not found." }, { status: 404 });
    }

    const post = await prisma.post.update({
      where: { slug },
      data: { viewCount: { increment: 1 } },
      include: {
        author: {
          select: {
            id: true,
            name: true,
            email: true,
            profile: true,
          },
        },
        categories: true,
        tags: true,
        _count: {
          select: {
            likes: true,
            bookmarks: true,
            comments: true,
          },
        },
      },
    });

    // 2. Optional: inspect if currently logged in user liked or bookmarked this post
    const payload = getAuthUser(request);
    let isLiked = false;
    let isBookmarked = false;
    let isFollowingAuthor = false;

    if (payload) {
      const [likeRecord, bookmarkRecord, followRecord] = await Promise.all([
        prisma.like.findUnique({
          where: {
            userId_postId: {
              userId: payload.userId,
              postId: post.id,
            },
          },
        }),
        prisma.bookmark.findUnique({
          where: {
            userId_postId: {
              userId: payload.userId,
              postId: post.id,
            },
          },
        }),
        prisma.follow.findUnique({
          where: {
            followerId_followingId: {
              followerId: payload.userId,
              followingId: post.authorId,
            },
          },
        }),
      ]);

      isLiked = !!likeRecord;
      isBookmarked = !!bookmarkRecord;
      isFollowingAuthor = !!followRecord;
    }

    return NextResponse.json({
      post,
      isLiked,
      isBookmarked,
      isFollowingAuthor,
    });
  } catch (error) {
    console.error("❌ Single Post GET Error:", error);
    return NextResponse.json(
      { error: "Internal server error fetching post." },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: { slug: string } }
) {
  try {
    const payload = getAuthUser(request);
    if (!payload) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const { slug } = params;
    const body = await request.json();
    const { title, summary, content, coverImage, categories, tags, published } = body;

    // Fetch existing post to check ownership
    const post = await prisma.post.findUnique({
      where: { slug },
    });

    if (!post) {
      return NextResponse.json({ error: "Post not found." }, { status: 404 });
    }

    if (post.authorId !== payload.userId && payload.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Forbidden. You do not own this post." },
        { status: 403 }
      );
    }

    const updateData: any = {};
    if (title) updateData.title = title;
    if (summary) updateData.summary = summary;
    if (content) {
      updateData.content = content;
      updateData.readingTime = calculateReadingTime(content);
    }
    if (coverImage) updateData.coverImage = coverImage;
    if (typeof published === "boolean") updateData.published = published;

    // Handle tags and categories relation updates if supplied
    if (categories) {
      updateData.categories = {
        set: categories.map((id: string) => ({ id })),
      };
    }

    if (tags) {
      updateData.tags = {
        set: [], // Clear out connections
        connectOrCreate: tags.map((name: string) => {
          const slugified = name.toLowerCase().trim().replace(/\s+/g, "-");
          return {
            where: { name },
            create: { name, slug: slugified },
          };
        }),
      };
    }

    const updatedPost = await prisma.post.update({
      where: { slug },
      data: updateData,
      include: {
        categories: true,
        tags: true,
      },
    });

    return NextResponse.json({
      message: "Post updated successfully.",
      post: updatedPost,
    });
  } catch (error) {
    console.error("❌ Single Post PUT Error:", error);
    return NextResponse.json(
      { error: "Internal server error updating post." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { slug: string } }
) {
  try {
    const payload = getAuthUser(request);
    if (!payload) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const { slug } = params;

    // Locate post
    const post = await prisma.post.findUnique({
      where: { slug },
    });

    if (!post) {
      return NextResponse.json({ error: "Post not found." }, { status: 404 });
    }

    // Verify ownership or admin level
    if (post.authorId !== payload.userId && payload.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Forbidden. You are not allowed to delete this post." },
        { status: 403 }
      );
    }

    await prisma.post.delete({
      where: { slug },
    });

    return NextResponse.json({
      message: "Post deleted successfully.",
    });
  } catch (error) {
    console.error("❌ Single Post DELETE Error:", error);
    return NextResponse.json(
      { error: "Internal server error deleting post." },
      { status: 500 }
    );
  }
}
