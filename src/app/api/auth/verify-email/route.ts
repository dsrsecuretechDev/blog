import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { token, userId } = body;

    if (!token && !userId) {
      return NextResponse.json(
        { error: "Token or User ID is required." },
        { status: 400 }
      );
    }

    // Mock validation: if userId is provided, directly verify it for easy offline validation.
    // If token is provided, verify against custom token.
    const user = await prisma.user.findFirst({
      where: userId ? { id: userId } : { verificationToken: token },
    });

    if (!user) {
      return NextResponse.json(
        { error: "Invalid verification token or User ID." },
        { status: 404 }
      );
    }

    await prisma.user.update({
      where: { id: user.id },
      data: {
        emailVerified: true,
        verificationToken: null,
      },
    });

    return NextResponse.json({
      message: "Email successfully verified!",
    });
  } catch (error) {
    console.error("❌ Email verification API error:", error);
    return NextResponse.json(
      { error: "Internal server error during email verification." },
      { status: 500 }
    );
  }
}
