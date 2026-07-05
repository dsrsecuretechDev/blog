import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth";

export async function GET(request: NextRequest) {
  try {
    const payload = getAuthUser(request);
    if (!payload || payload.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden. Admin access required." }, { status: 403 });
    }

    // 1. Gather global counts in parallel
    const [userCount, postCount, commentCount, viewStats] = await Promise.all([
      prisma.user.count(),
      prisma.post.count(),
      prisma.comment.count(),
      prisma.post.aggregate({
        _sum: {
          viewCount: true,
        },
      }),
    ]);

    // 2. Fetch category distribution
    const categoriesBreakdown = await prisma.category.findMany({
      select: {
        id: true,
        name: true,
        _count: {
          select: { posts: true },
        },
      },
    });

    // 3. Fetch popular posts (top 5 by views)
    const topPosts = await prisma.post.findMany({
      orderBy: { viewCount: "desc" },
      take: 5,
      select: {
        id: true,
        title: true,
        slug: true,
        viewCount: true,
        createdAt: true,
        author: {
          select: { name: true },
        },
      },
    });

    return NextResponse.json({
      metrics: {
        totalUsers: userCount,
        totalPosts: postCount,
        totalComments: commentCount,
        totalViews: viewStats._sum.viewCount || 0,
      },
      categoriesBreakdown: categoriesBreakdown.map((cat) => ({
        name: cat.name,
        count: cat._count.posts,
      })),
      topPosts,
    });
  } catch (error) {
    console.error("❌ Admin Analytics Error:", error);
    return NextResponse.json(
      { error: "Internal server error gathering analytics." },
      { status: 500 }
    );
  }
}
