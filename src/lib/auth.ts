import { NextRequest } from "next/server";
import { verifyAccessToken, TokenPayload } from "./jwt";

export function getAuthUser(request: NextRequest): TokenPayload | null {
  const token = request.cookies.get("accessToken")?.value;
  if (!token) return null;
  return verifyAccessToken(token);
}
