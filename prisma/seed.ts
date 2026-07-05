import { PrismaClient, Role, NotificationType } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Starting database seeding...");

  // 1. Clean existing records in dependency order
  await prisma.notification.deleteMany();
  await prisma.userPermission.deleteMany();
  await prisma.follow.deleteMany();
  await prisma.bookmark.deleteMany();
  await prisma.like.deleteMany();
  await prisma.comment.deleteMany();
  await prisma.post.deleteMany();
  await prisma.tag.deleteMany();
  await prisma.category.deleteMany();
  await prisma.profile.deleteMany();
  await prisma.user.deleteMany();

  console.log("🧹 Database cleared.");

  // 2. Hash password for seed users
  const hashedPassword = await bcrypt.hash("password123", 10);

  // 3. Create Seed Users
  const admin = await prisma.user.create({
    data: {
      email: "admin@knowledgeshare.com",
      name: "Alex Admin",
      passwordHash: hashedPassword,
      role: Role.ADMIN,
      emailVerified: true,
      profile: {
        create: {
          bio: "Lead Administrator and Moderator of knowledgeshare platform.",
          avatarUrl: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80",
          twitter: "alex_admin",
          github: "alex_admin_git",
          website: "https://knowledgeshare.com",
        },
      },
      permissions: {
        createMany: {
          data: [
            { name: "CREATE_POST" },
            { name: "DELETE_ANY_POST" },
            { name: "MODERATE_COMMENTS" },
            { name: "MANAGE_ROLES" },
          ],
        },
      },
    },
  });

  const author1 = await prisma.user.create({
    data: {
      email: "sarah@knowledgeshare.com",
      name: "Sarah Dev",
      passwordHash: hashedPassword,
      role: Role.AUTHOR,
      emailVerified: true,
      profile: {
        create: {
          bio: "Senior Full Stack Engineer, open-source enthusiast, and tech writer.",
          avatarUrl: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80",
          twitter: "sarahdev",
          github: "sarahdev_github",
          website: "https://sarahdev.io",
        },
      },
      permissions: {
        createMany: {
          data: [
            { name: "CREATE_POST" },
            { name: "EDIT_OWN_POST" },
            { name: "DELETE_OWN_POST" },
          ],
        },
      },
    },
  });

  const author2 = await prisma.user.create({
    data: {
      email: "marcus@knowledgeshare.com",
      name: "Marcus Design",
      passwordHash: hashedPassword,
      role: Role.AUTHOR,
      emailVerified: true,
      profile: {
        create: {
          bio: "UI/UX Designer, CSS wizard, and typography lover.",
          avatarUrl: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80",
          twitter: "marcusdesign",
          github: "marcusdesign_git",
          website: "https://marcusdesign.com",
        },
      },
      permissions: {
        createMany: {
          data: [
            { name: "CREATE_POST" },
            { name: "EDIT_OWN_POST" },
            { name: "DELETE_OWN_POST" },
          ],
        },
      },
    },
  });

  const user = await prisma.user.create({
    data: {
      email: "user@knowledgeshare.com",
      name: "John Reader",
      passwordHash: hashedPassword,
      role: Role.USER,
      emailVerified: true,
      profile: {
        create: {
          bio: "Avid reader, software student, and lifelong learner.",
          avatarUrl: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80",
        },
      },
      permissions: {
        createMany: {
          data: [
            { name: "CREATE_COMMENT" },
            { name: "LIKE_POST" },
            { name: "BOOKMARK_POST" },
          ],
        },
      },
    },
  });

  console.log("👤 Users & Profiles seeded successfully.");

  // 4. Create Categories
  const categories = await Promise.all([
    prisma.category.create({ data: { name: "Technology", slug: "technology" } }),
    prisma.category.create({ data: { name: "Design", slug: "design" } }),
    prisma.category.create({ data: { name: "Productivity", slug: "productivity" } }),
    prisma.category.create({ data: { name: "Development", slug: "development" } }),
    prisma.category.create({ data: { name: "Career", slug: "career" } }),
  ]);

  console.log("📁 Categories seeded successfully.");

  // 5. Create Tags
  const tags = await Promise.all([
    prisma.tag.create({ data: { name: "Next.js 15", slug: "nextjs-15" } }),
    prisma.tag.create({ data: { name: "React", slug: "react" } }),
    prisma.tag.create({ data: { name: "Tailwind CSS", slug: "tailwind-css" } }),
    prisma.tag.create({ data: { name: "TypeScript", slug: "typescript" } }),
    prisma.tag.create({ data: { name: "UX Design", slug: "ux-design" } }),
    prisma.tag.create({ data: { name: "SaaS", slug: "saas" } }),
    prisma.tag.create({ data: { name: "Career Growth", slug: "career-growth" } }),
  ]);

  console.log("🏷️ Tags seeded successfully.");

  // 6. Create Blog Posts
  const post1 = await prisma.post.create({
    data: {
      authorId: author1.id,
      title: "Mastering Next.js 15 App Router & Server Actions",
      slug: "mastering-nextjs-15-app-router-server-actions",
      summary: "Explore the new architectural features of Next.js 15 including async request APIs, React 19 server features, and optimized Server Actions.",
      content: `Next.js 15 is officially here, and it brings a suite of powerful updates that integrate deeply with React 19's capabilities. Whether you're building a content platform, SaaS backend, or simple landing page, the App Router framework makes components elegant and incredibly performant.

### Core Architecture Updates

1. **Async Request APIs**: Header, cookie, and route parameters are now accessed asynchronously.
2. **React 19 Server Actions**: Integrated hooks such as \`useActionState\` and \`useOptimistic\` make forms fully reactive.
3. **Advanced Caching**: Default caching settings have changed from cache-by-default to dynamic-by-default, preventing stale data issues out of the box.

Let's look at a simple Server Action implementation:

\`\`\`typescript
"use server";

import { revalidatePath } from "next/cache";

export async function createPost(formData: FormData) {
  const title = formData.get("title");
  // Save to database...
  revalidatePath("/posts");
}
\`\`\`

By utilizing these new components, your SaaS frontend loads instantly and benefits from robust SEO settings.`,
      coverImage: "https://images.unsplash.com/photo-1618401471353-b98aedd07871?w=800&auto=format&fit=crop&q=80",
      readingTime: 4,
      viewCount: 350,
      published: true,
      categories: { connect: [{ id: categories[0].id }, { id: categories[3].id }] },
      tags: { connect: [{ id: tags[0].id }, { id: tags[1].id }, { id: tags[3].id }] },
      createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000), // 5 days ago
    },
  });

  const post2 = await prisma.post.create({
    data: {
      authorId: author2.id,
      title: "Modern Typography & Visual Hierarchy in SaaS Designs",
      slug: "modern-typography-visual-hierarchy-saas-designs",
      summary: "Understand the visual mechanics that make layouts look professional. A comprehensive guide on fonts, scales, line heights, and layout rules.",
      content: `Good typography isn't just about picking a nice font. It's about organizing and conveying content in a clear, accessible, and structured hierarchy that helps users achieve their goals.

### The Magic 60-30-10 Rule in Layouts

- **60% Primary Color**: The dominant background (sleek off-white or deep navy dark mode).
- **30% Secondary Elements**: Body font size, navigation columns, forms, cards.
- **10% Accent Triggers**: Call to action buttons, tag highlights, and selected states.

### Establishing the Perfect Typographic Scale

Using tools like a perfect fourth scale allows you to maintain ratios between heading levels:
- H1: 2.25rem (36px) - The Hero statement
- H2: 1.5rem (24px) - Feature sections
- H3: 1.25rem (20px) - Component titles
- Body: 1rem (16px) - Readable long-form narrative

Always test readability by activating clean fonts like Inter, Outfit, or Roboto. Check contrast metrics under WCAG guidelines for fully inclusive access.`,
      coverImage: "https://images.unsplash.com/photo-1561070791-26c113006238?w=800&auto=format&fit=crop&q=80",
      readingTime: 3,
      viewCount: 220,
      published: true,
      categories: { connect: [{ id: categories[1].id }] },
      tags: { connect: [{ id: tags[2].id }, { id: tags[4].id }] },
      createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000), // 2 days ago
    },
  });

  const post3 = await prisma.post.create({
    data: {
      authorId: author1.id,
      title: "The Ultimate Guide to Redux Toolkit with TypeScript",
      slug: "the-ultimate-guide-redux-toolkit-typescript",
      summary: "Learn how to build lightweight, type-safe global states inside React applications with slices, thunks, and async aggregations.",
      content: `Global state management shouldn't be a source of boilerplate or complexity. Redux Toolkit (RTK) standardizes state creation so that type safety is guaranteed with minimal effort.

### Defining Your First Slice

Slices bundle actions, initial state, and reducers in a single file:

\`\`\`typescript
import { createSlice, PayloadAction } from "@reduxjs/toolkit";

interface AuthState {
  user: string | null;
  isAuthenticated: boolean;
}

const initialState: AuthState = { user: null, isAuthenticated: false };

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    login(state, action: PayloadAction<string>) {
      state.user = action.payload;
      state.isAuthenticated = true;
    }
  }
});
\`\`\``,
      coverImage: "https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=800&auto=format&fit=crop&q=80",
      readingTime: 5,
      viewCount: 150,
      published: true,
      categories: { connect: [{ id: categories[3].id }] },
      tags: { connect: [{ id: tags[3].id }] },
      createdAt: new Date(Date.now() - 12 * 60 * 60 * 1000), // 12 hours ago
    },
  });

  const postDraft = await prisma.post.create({
    data: {
      authorId: author1.id,
      title: "Draft Post: Future of AI in Web Development",
      slug: "draft-post-future-of-ai-web-development",
      summary: "An upcoming blog regarding agentic software platforms and their impact on engineer productivity.",
      content: "This is a draft post. It should not appear on public feeds until published.",
      published: false,
      categories: { connect: [{ id: categories[0].id }] },
      tags: { connect: [{ id: tags[5].id }] },
    },
  });

  console.log("📝 Blog Posts seeded successfully (including drafts).");

  // 7. Create Comments (with Nesting)
  const comment1 = await prisma.comment.create({
    data: {
      postId: post1.id,
      authorId: user.id,
      content: "This is an incredible breakdown! The Server Actions section made it very clear.",
    },
  });

  const reply1 = await prisma.comment.create({
    data: {
      postId: post1.id,
      authorId: author1.id,
      parentId: comment1.id,
      content: "Thanks John! Glad the examples helped clarify the implementation flow.",
    },
  });

  const reply2 = await prisma.comment.create({
    data: {
      postId: post1.id,
      authorId: user.id,
      parentId: reply1.id,
      content: "Awesome, can't wait for your next article!",
    },
  });

  const comment2 = await prisma.comment.create({
    data: {
      postId: post2.id,
      authorId: user.id,
      content: "Lovely tips about the visual hierarchy! Saving this for my SaaS app design.",
    },
  });

  console.log("💬 Comments (nested) seeded successfully.");

  // 8. Create Likes & Bookmarks
  await prisma.like.createMany({
    data: [
      { userId: user.id, postId: post1.id },
      { userId: author2.id, postId: post1.id },
      { userId: user.id, postId: post2.id },
    ],
  });

  await prisma.bookmark.createMany({
    data: [
      { userId: user.id, postId: post1.id },
      { userId: author1.id, postId: post2.id },
    ],
  });

  console.log("❤️ Likes & Bookmarks seeded successfully.");

  // 9. Follows Setup
  await prisma.follow.createMany({
    data: [
      { followerId: user.id, followingId: author1.id },
      { followerId: user.id, followingId: author2.id },
      { followerId: author2.id, followingId: author1.id },
    ],
  });

  console.log("👥 Follow metrics seeded successfully.");

  // 10. Notifications Setup
  await prisma.notification.createMany({
    data: [
      {
        userId: author1.id,
        type: NotificationType.COMMENT,
        sourceId: user.id,
        postId: post1.id,
        commentId: comment1.id,
        isRead: false,
      },
      {
        userId: author1.id,
        type: NotificationType.LIKE,
        sourceId: user.id,
        postId: post1.id,
        isRead: true,
      },
      {
        userId: author1.id,
        type: NotificationType.FOLLOW,
        sourceId: user.id,
        isRead: false,
      },
    ],
  });

  console.log("🔔 Notifications logs seeded successfully.");
  console.log("🎉 Database seeding complete!");
}

main()
  .catch((e) => {
    console.error("❌ Seeding failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
