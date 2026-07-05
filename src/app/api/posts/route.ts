import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth";
import { slugify } from "@/lib/slugify";
import { calculateReadingTime } from "@/lib/readingTime";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get("page") || "1", 10);
    const limit = parseInt(searchParams.get("limit") || "10", 10);
    const categorySlug = searchParams.get("category");
    const tagSlug = searchParams.get("tag");
    const authorId = searchParams.get("author");
    const search = searchParams.get("search");
    const sort = searchParams.get("sort") || "recent"; // recent, trending, popular
    const dashboard = searchParams.get("dashboard") === "true";

    const skip = (page - 1) * limit;

    // Build Prisma query clauses
    const whereClause: any = {};

    // By default, only retrieve published blogs, unless requesting own author dashboard
    if (dashboard && authorId) {
      whereClause.authorId = authorId;
    } else {
      whereClause.published = true;
      if (authorId) whereClause.authorId = authorId;
    }

    if (categorySlug) {
      whereClause.categories = {
        some: { slug: categorySlug },
      };
    }

    if (tagSlug) {
      whereClause.tags = {
        some: { slug: tagSlug },
      };
    }

    if (search) {
      whereClause.OR = [
        { title: { contains: search, mode: "insensitive" } },
        { summary: { contains: search, mode: "insensitive" } },
        { content: { contains: search, mode: "insensitive" } },
      ];
    }

    // Determine sorting criteria
    let orderByClause: any = { createdAt: "desc" };
    if (sort === "trending") {
      orderByClause = { viewCount: "desc" };
    } else if (sort === "popular") {
      orderByClause = {
        likes: {
          _count: "desc",
        },
      };
    }

    // Fetch in parallel
    const [posts, totalCount] = await Promise.all([
      prisma.post.findMany({
        where: whereClause,
        orderBy: orderByClause,
        skip,
        take: limit,
        include: {
          author: {
            select: {
              id: true,
              name: true,
              profile: {
                select: {
                  avatarUrl: true,
                  bio: true,
                },
              },
            },
          },
          categories: true,
          tags: true,
          _count: {
            select: {
              likes: true,
              comments: true,
            },
          },
        },
      }),
      prisma.post.count({ where: whereClause }),
    ]);

    return NextResponse.json({
      posts,
      pagination: {
        page,
        limit,
        totalCount,
        totalPages: Math.ceil(totalCount / limit),
      },
    });
  } catch (error) {
    console.error("❌ Fetch Posts API Error:", error);
    return NextResponse.json(
      { error: "Internal server error fetching posts." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const payload = getAuthUser(request);
    if (!payload) {
      return NextResponse.json(
        { error: "Unauthorized. Please log in first." },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { title, summary, content, coverImage, categories, tags, published } = body;

    if (!title || !content || !summary) {
      return NextResponse.json(
        { error: "Title, summary, and content are required." },
        { status: 400 }
      );
    }

    // Compute derived properties
    const slug = slugify(title);
    const readingTime = calculateReadingTime(content);

    // Create the blog post
    const post = await prisma.post.create({
      data: {
        authorId: payload.userId,
        title,
        slug,
        summary,
        content,
        coverImage: coverImage || "https://images.unsplash.com/photo-1499750310107-5fef28a66643?w=800&auto=format&fit=crop&q=80",
        readingTime,
        published: published ?? false,
        categories: {
          connect: categories ? categories.map((id: string) => ({ id })) : [],
        },
        tags: {
          // Connect existing or create tags on the fly
          connectOrCreate: tags
            ? tags.map((name: string) => {
                const slugified = name.toLowerCase().trim().replace(/\s+/g, "-");
                return {
                  where: { name },
                  create: { name, slug: slugified },
                };
              })
            : [],
        },
      },
      include: {
        categories: true,
        tags: true,
      },
    });

    // Automatically trigger an AUTHOR role upgrade if the user is a standard USER
    if (payload.role === "USER") {
      await prisma.user.update({
        where: { id: payload.userId },
        data: { role: "AUTHOR" },
      });
    }

    return NextResponse.json(
      {
        message: "Post created successfully.",
        post,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("❌ Create Post API Error:", error);
    return NextResponse.json(
      { error: "Internal server error creating post." },
      { status: 500 }
    );
  }
}
