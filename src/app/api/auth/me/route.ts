import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth";
import { verifyRefreshToken, signAccessToken } from "@/lib/jwt";

export async function GET(request: NextRequest) {
  try {
    // 1. Attempt access validation
    const payload = getAuthUser(request);

    if (payload) {
      const user = await prisma.user.findUnique({
        where: { id: payload.userId },
        include: { profile: true, permissions: true },
      });

      if (user) {
        return NextResponse.json({
          user: {
            id: user.id,
            email: user.email,
            name: user.name,
            role: user.role,
            profile: user.profile,
            permissions: user.permissions.map((p) => p.name),
          },
        });
      }
    }

    // 2. Fallback to refresh token if access expired/missing
    const refreshToken = request.cookies.get("refreshToken")?.value;
    if (!refreshToken) {
      return NextResponse.json({ user: null }, { status: 200 }); // Not logged in
    }

    const refreshPayload = verifyRefreshToken(refreshToken);
    if (!refreshPayload) {
      // Refresh token is also expired/invalid, clear cookies
      const response = NextResponse.json({ user: null }, { status: 200 });
      response.cookies.set("accessToken", "", { path: "/", maxAge: 0 });
      response.cookies.set("refreshToken", "", { path: "/", maxAge: 0 });
      return response;
    }

    // Refresh valid, re-issue new Access Token
    const user = await prisma.user.findUnique({
      where: { id: refreshPayload.userId },
      include: { profile: true, permissions: true },
    });

    if (!user) {
      return NextResponse.json({ user: null }, { status: 200 });
    }

    const permissions = user.permissions.map((p) => p.name);

    const newAccessToken = signAccessToken({
      userId: user.id,
      email: user.email,
      role: user.role,
      permissions,
    });

    const response = NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        profile: user.profile,
        permissions,
      },
    });

    response.cookies.set("accessToken", newAccessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 15 * 60,
    });

    return response;
  } catch (error) {
    console.error("❌ Session validation API error:", error);
    return NextResponse.json(
      { error: "Internal server error check-session." },
      { status: 500 }
    );
  }
}
