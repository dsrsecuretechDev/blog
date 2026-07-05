import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { signAccessToken, signRefreshToken } from "@/lib/jwt";

export async function GET(request: NextRequest) {
  try {
    const email = "google_user@knowledgeshare.com";
    const name = "Gordan Google";
    
    // Look up or seed Google mock user
    let user = await prisma.user.findUnique({
      where: { email },
      include: { profile: true, permissions: true },
    });

    if (!user) {
      user = await prisma.user.create({
        data: {
          email,
          name,
          emailVerified: true,
          role: "USER", // Default role
          profile: {
            create: {
              bio: "Signed up via secure simulated Google OAuth login.",
              avatarUrl: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80",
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
        include: { profile: true, permissions: true },
      });
    }

    const permissions = user.permissions.map((p) => p.name);

    const tokenPayload = {
      userId: user.id,
      email: user.email,
      role: user.role,
      permissions,
    };

    const accessToken = signAccessToken(tokenPayload);
    const refreshToken = signRefreshToken(tokenPayload);

    // Redirect to dashboard with active session
    const response = NextResponse.redirect(new URL("/dashboard", request.url));

    // Cookie injectors
    response.cookies.set("accessToken", accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 15 * 60,
    });

    response.cookies.set("refreshToken", refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 7 * 24 * 60 * 60,
    });

    return response;
  } catch (error) {
    console.error("❌ Google OAuth Mock error:", error);
    return NextResponse.redirect(new URL("/login?error=oauth_failed", request.url));
  }
}
