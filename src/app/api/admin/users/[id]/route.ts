import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth";

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const payload = getAuthUser(request);
    if (!payload || payload.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden. Admin access required." }, { status: 403 });
    }

    const { id } = params; // Target User ID

    // Fetch user details including profile, follows, likes, and comments
    const user = await prisma.user.findUnique({
      where: { id },
      include: {
        profile: true,
        permissions: true,
        followers: {
          include: {
            follower: {
              include: { profile: true }
            }
          }
        },
        following: {
          include: {
            following: {
              include: { profile: true }
            }
          }
        },
        likes: {
          include: {
            post: {
              include: {
                author: { select: { name: true } },
                categories: true
              }
            }
          },
          orderBy: { createdAt: "desc" }
        },
        comments: {
          include: {
            post: { select: { title: true, slug: true } }
          },
          orderBy: { createdAt: "desc" }
        }
      }
    });

    if (!user) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }

    // Format follows rosters
    const followers = user.followers.map((f) => ({
      id: f.follower.id,
      name: f.follower.name,
      email: f.follower.email,
      role: f.follower.role,
      avatarUrl: f.follower.profile?.avatarUrl,
      bio: f.follower.profile?.bio
    }));

    const following = user.following.map((f) => ({
      id: f.following.id,
      name: f.following.name,
      email: f.following.email,
      role: f.following.role,
      avatarUrl: f.following.profile?.avatarUrl,
      bio: f.following.profile?.bio
    }));

    // Format liked posts
    const likedPosts = user.likes
      .filter((l) => l.post !== null)
      .map((l) => ({
        id: l.post.id,
        title: l.post.title,
        slug: l.post.slug,
        summary: l.post.summary,
        coverImage: l.post.coverImage,
        readingTime: l.post.readingTime,
        createdAt: l.post.createdAt,
        author: l.post.author,
        categories: l.post.categories
      }));

    // Format written comments
    const writtenComments = user.comments.map((c) => ({
      id: c.id,
      postId: c.postId,
      content: c.content,
      createdAt: c.createdAt,
      postTitle: c.post?.title || "Deleted Story",
      postSlug: c.post?.slug || ""
    }));

    return NextResponse.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        createdAt: user.createdAt,
        profile: user.profile,
        permissions: user.permissions.map((p) => p.name)
      },
      followers,
      following,
      likedPosts,
      comments: writtenComments
    });
  } catch (error) {
    console.error("❌ Admin User details API error:", error);
    return NextResponse.json(
      { error: "Internal server error fetching user detailed statistics." },
      { status: 500 }
    );
  }
}
