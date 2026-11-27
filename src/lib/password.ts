import { createHash, randomBytes } from "crypto";

/** Hash password pakai SHA-256 (cukup untuk konteks internal kampus) */
export function hashPassword(plain: string): string {
  return createHash("sha256").update(plain).digest("hex");
}

/** Bandingkan password plain dengan hash yang tersimpan */
export function verifyPassword(plain: string, hash: string): boolean {
  return hashPassword(plain) === hash;
}

/** Buat password acak 8 karakter (huruf + angka, tanpa karakter membingungkan) */
export function generatePassword(length = 8): string {
  const chars = "abcdefghjkmnpqrstuvwxyz23456789";
  const bytes = randomBytes(length);
  return Array.from(bytes)
    .map((b) => chars[b % chars.length])
    .join("");
}
