import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email } = body;

    if (!email) {
      return NextResponse.json(
        { error: "Email is required." },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    });

    if (!user) {
      return NextResponse.json(
        { error: "No user found with that email address." },
        { status: 404 }
      );
    }

    // Generate random mock reset token (expires in 1 hour)
    const resetToken = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
    const expiry = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

    await prisma.user.update({
      where: { id: user.id },
      data: {
        resetToken,
        resetTokenExpiry: expiry,
      },
    });

    // We return the token to simulate receiving an email link for easy local evaluation
    return NextResponse.json({
      message: "Reset link generated successfully.",
      resetToken, // Returning to frontend for automated/manual mockup simulation
    });
  } catch (error) {
    console.error("❌ Forgot Password API Error:", error);
    return NextResponse.json(
      { error: "Internal server error during password recovery." },
      { status: 500 }
    );
  }
}
