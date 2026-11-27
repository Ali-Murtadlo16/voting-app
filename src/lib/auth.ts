import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import type { JwtPayload, Peran } from "./types";

const secret = new TextEncoder().encode(
  process.env.AUTH_SECRET ?? "rahasia-dev-ganti-di-production-32char"
);

const COOKIE = "bv_token";

/** Buat JWT dan simpan ke cookie */
export async function createSession(payload: Omit<JwtPayload, "iat" | "exp">) {
  const token = await new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("12h")
    .sign(secret);

  const jar = await cookies();
  jar.set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 60 * 60 * 12,
    path: "/",
  });
}

/** Baca dan verifikasi JWT dari cookie. Kembalikan null kalau tidak valid */
export async function getSession(): Promise<JwtPayload | null> {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (!token) return null;

  try {
    const { payload } = await jwtVerify(token, secret);
    return payload as unknown as JwtPayload;
  } catch {
    return null;
  }
}

/** Hapus cookie sesi (logout) */
export async function deleteSession() {
  const jar = await cookies();
  jar.delete(COOKIE);
}

/** Middleware helper: cek sesi dan peran. Lempar Response kalau tidak boleh */
export async function requireSession(
  allowed: Peran[]
): Promise<JwtPayload> {
  const session = await getSession();
  if (!session) {
    throw new Response("Unauthorized", { status: 401 });
  }
  if (!allowed.includes(session.peran)) {
    throw new Response("Forbidden", { status: 403 });
  }
  return session;
}