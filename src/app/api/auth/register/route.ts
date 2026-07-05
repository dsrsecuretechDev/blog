import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/bcrypt";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email, name, password } = body;

    // Simple validation
    if (!email || !name || !password) {
      return NextResponse.json(
        { error: "Email, name, and password are required." },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: "Password must be at least 6 characters long." },
        { status: 400 }
      );
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    // Check if email already registered
    const existingUser = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    });

    if (existingUser) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 }
      );
    }

    // Encrypt password
    const passwordHash = await hashPassword(password);

    // Create user and profile in a single atomic transaction
    const newUser = await prisma.user.create({
      data: {
        email: email.toLowerCase(),
        name,
        passwordHash,
        profile: {
          create: {
            bio: `Hello! I am ${name}, glad to share my knowledge here.`,
            avatarUrl: `https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80`,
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
      include: {
        profile: true,
        permissions: true,
      },
    });

    // Return the safe user representation
    return NextResponse.json(
      {
        message: "User registered successfully.",
        user: {
          id: newUser.id,
          email: newUser.email,
          name: newUser.name,
          role: newUser.role,
          profile: newUser.profile,
          permissions: newUser.permissions.map((p) => p.name),
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("❌ Registration API Error:", error);
    return NextResponse.json(
      { error: "Internal server error during registration." },
      { status: 500 }
    );
  }
}
