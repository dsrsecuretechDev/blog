import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// Edge-safe JWT decoder to inspect claim values (exp, role)
function parseJwt(token: string) {
  try {
    const base64Url = token.split(".")[1];
    if (!base64Url) return null;
    const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
    
    // Decode base64 in an edge-compatible manner
    const decoded = atob(base64);
    const jsonPayload = decodeURIComponent(
      decoded
        .split("")
        .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
        .join("")
    );
    return JSON.parse(jsonPayload);
  } catch (error) {
    return null;
  }
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  
  // Retrieve token from HttpOnly cookies
  const token = request.cookies.get("accessToken")?.value;
  
  const protectedPaths = ["/dashboard", "/admin", "/posts/create", "/posts/edit", "/settings", "/bookmarks", "/notifications"];
  const isProtected = protectedPaths.some((path) => pathname.startsWith(path));

  if (isProtected) {
    if (!token) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("callbackUrl", pathname);
      return NextResponse.redirect(loginUrl);
    }

    const payload = parseJwt(token);
    
    // If decoding failed or token is expired
    if (!payload || !payload.exp || Date.now() >= payload.exp * 1000) {
      const response = NextResponse.redirect(new URL("/login", request.url));
      response.cookies.delete("accessToken");
      response.cookies.delete("refreshToken");
      return response;
    }

    // Role-based auth protection
    if (pathname.startsWith("/admin") && payload.role !== "ADMIN") {
      return NextResponse.redirect(new URL("/dashboard", request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/admin/:path*",
    "/posts/create",
    "/posts/edit/:path*",
    "/settings",
    "/bookmarks",
    "/notifications",
  ],
};
