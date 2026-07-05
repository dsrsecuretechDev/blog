import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET || "knowledgeshare_jwt_secret_token_key_change_me_12345";
const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || "knowledgeshare_jwt_refresh_secret_token_key_change_me_12345";

export interface TokenPayload {
  userId: string;
  email: string;
  role: string;
  permissions: string[];
}

export function signAccessToken(payload: TokenPayload): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: "15m" });
}

export function signRefreshToken(payload: TokenPayload): string {
  return jwt.sign(payload, JWT_REFRESH_SECRET, { expiresIn: "7d" });
}

export function verifyAccessToken(token: string): TokenPayload | null {
  try {
    return jwt.verify(token, JWT_SECRET) as TokenPayload;
  } catch (error) {
    return null;
  }
}

export function verifyRefreshToken(token: string): TokenPayload | null {
  try {
    return jwt.verify(token, JWT_REFRESH_SECRET) as TokenPayload;
  } catch (error) {
    return null;
  }
}
