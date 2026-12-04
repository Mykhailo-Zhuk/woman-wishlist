import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { cookies } from "next/headers";

export const SESSION_COOKIE_NAME = "wl_session";
export const GIVER_COOKIE_NAME = "wl_giver_session";
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 30; // 30 days

let cachedSecret: string | null = null;

function getAuthSecret(): string {
  if (process.env.AUTH_SECRET) {
    return process.env.AUTH_SECRET;
  }
  if (cachedSecret) {
    return cachedSecret;
  }

  const secretPath = process.env.VERCEL
    ? "/tmp/.auth-secret"
    : path.join(process.cwd(), "data", ".auth-secret");
  try {
    if (fs.existsSync(secretPath)) {
      const existing = fs.readFileSync(secretPath, "utf8").trim();
      if (existing.length >= 32) {
        cachedSecret = existing;
        return existing;
      }
    }
    fs.mkdirSync(path.dirname(secretPath), { recursive: true });
    const generated = crypto.randomBytes(32).toString("hex");
    fs.writeFileSync(secretPath, generated, { mode: 0o600 });
    cachedSecret = generated;
    return generated;
  } catch {
    cachedSecret = crypto.randomBytes(32).toString("hex");
    return cachedSecret;
  }
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, keyHex] = storedHash.split(":");
  if (!salt || !keyHex) return false;
  try {
    const keyBuf = Buffer.from(keyHex, "hex");
    const derivedBuf = crypto.scryptSync(password, salt, 64);
    if (keyBuf.length !== derivedBuf.length) return false;
    return crypto.timingSafeEqual(keyBuf, derivedBuf);
  } catch {
    return false;
  }
}

export function signSessionToken(userId: string): string {
  const exp = Date.now() + SESSION_TTL_MS;
  const payload = Buffer.from(JSON.stringify({ uid: userId, exp })).toString(
    "base64url"
  );
  const sig = crypto
    .createHmac("sha256", getAuthSecret())
    .update(payload)
    .digest("base64url");
  return `${payload}.${sig}`;
}

export function verifySessionToken(token: string): string | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  if (!payload || !sig) return null;

  const expectedSig = crypto
    .createHmac("sha256", getAuthSecret())
    .update(payload)
    .digest("base64url");

  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (
    sigBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(sigBuf, expectedBuf)
  ) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8")
    ) as { uid?: unknown; exp?: unknown };
    if (
      typeof parsed.uid !== "string" ||
      typeof parsed.exp !== "number" ||
      parsed.exp < Date.now()
    ) {
      return null;
    }
    return parsed.uid;
  } catch {
    return null;
  }
}

export async function getSessionUserId(): Promise<string | null> {
  const cookieStore = await cookies();
  const raw = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!raw) return null;
  return verifySessionToken(raw);
}

export async function setSessionCookie(userId: string): Promise<void> {
  const cookieStore = await cookies();
  const token = signSessionToken(userId);
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge: Math.floor(SESSION_TTL_MS / 1000),
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export function signGiverTokens(tokens: string[]): string {
  const uniqueTokens = Array.from(new Set(tokens)).slice(-20);
  const exp = Date.now() + SESSION_TTL_MS;
  const payload = Buffer.from(
    JSON.stringify({ tokens: uniqueTokens, exp })
  ).toString("base64url");
  const sig = crypto
    .createHmac("sha256", getAuthSecret())
    .update(payload)
    .digest("base64url");
  return `${payload}.${sig}`;
}

export function verifyGiverTokens(rawToken: string): string[] {
  const parts = rawToken.split(".");
  if (parts.length !== 2) return [];
  const [payload, sig] = parts;
  if (!payload || !sig) return [];

  const expectedSig = crypto
    .createHmac("sha256", getAuthSecret())
    .update(payload)
    .digest("base64url");

  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (
    sigBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(sigBuf, expectedBuf)
  ) {
    return [];
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8")
    ) as { tokens?: unknown; exp?: unknown };
    if (
      !Array.isArray(parsed.tokens) ||
      typeof parsed.exp !== "number" ||
      parsed.exp < Date.now()
    ) {
      return [];
    }
    return parsed.tokens.filter((t): t is string => typeof t === "string");
  } catch {
    return [];
  }
}

export async function isGiverAuthorized(shareToken: string): Promise<boolean> {
  const cookieStore = await cookies();
  const raw = cookieStore.get(GIVER_COOKIE_NAME)?.value;
  if (!raw) return false;
  return verifyGiverTokens(raw).includes(shareToken);
}

export async function authorizeGiverToken(shareToken: string): Promise<void> {
  const cookieStore = await cookies();
  const raw = cookieStore.get(GIVER_COOKIE_NAME)?.value;
  const current = raw ? verifyGiverTokens(raw) : [];
  const nextToken = signGiverTokens([...current, shareToken]);
  cookieStore.set(GIVER_COOKIE_NAME, nextToken, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge: Math.floor(SESSION_TTL_MS / 1000),
  });
}

export async function revokeGiverToken(shareToken: string): Promise<void> {
  const cookieStore = await cookies();
  const raw = cookieStore.get(GIVER_COOKIE_NAME)?.value;
  const current = raw ? verifyGiverTokens(raw) : [];
  const remaining = current.filter((t) => t !== shareToken);
  if (remaining.length === 0) {
    cookieStore.delete(GIVER_COOKIE_NAME);
    return;
  }
  const nextToken = signGiverTokens(remaining);
  cookieStore.set(GIVER_COOKIE_NAME, nextToken, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge: Math.floor(SESSION_TTL_MS / 1000),
  });
}
