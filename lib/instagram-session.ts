import { neon } from "@neondatabase/serverless";
import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
} from "node:crypto";

export type InstagramSession = {
  pageId: string;
  pageName: string;
  pageAccessToken: string;
  userAccessToken: string;
  instagramUserId: string;
  instagramUsername: string | null;
  connectedAt: string;
};

const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30;

function database() {
  // Vercel's Neon integration creates POSTGRES_URL by default.
  // Keep DATABASE_URL as a backwards-compatible override.
  const url = process.env.POSTGRES_URL || process.env.DATABASE_URL;
  if (!url) {
    throw new Error("POSTGRES_URL (or DATABASE_URL) is not configured.");
  }
  return neon(url);
}

function encryptionKey() {
  const secret = process.env.META_SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("META_SESSION_SECRET must contain at least 32 characters.");
  }
  return createHash("sha256").update(secret, "utf8").digest();
}

function encrypt(value: InstagramSession) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", encryptionKey(), iv);
  const ciphertext = Buffer.concat([
    cipher.update(JSON.stringify(value), "utf8"),
    cipher.final(),
  ]);
  return Buffer.concat([iv, cipher.getAuthTag(), ciphertext]).toString("base64url");
}

function decrypt(value: string): InstagramSession {
  const packed = Buffer.from(value, "base64url");
  if (packed.length < 29) throw new Error("Invalid encrypted session.");
  const iv = packed.subarray(0, 12);
  const tag = packed.subarray(12, 28);
  const ciphertext = packed.subarray(28);
  const decipher = createDecipheriv("aes-256-gcm", encryptionKey(), iv);
  decipher.setAuthTag(tag);
  const plaintext = Buffer.concat([
    decipher.update(ciphertext),
    decipher.final(),
  ]).toString("utf8");
  return JSON.parse(plaintext) as InstagramSession;
}

function hashSessionId(sessionId: string) {
  return createHash("sha256").update(sessionId, "utf8").digest("hex");
}

export function sessionCookieMaxAge() {
  return SESSION_MAX_AGE_SECONDS;
}

export async function createInstagramSession(
  payload: InstagramSession,
  tokenExpiresAt: Date,
) {
  const sessionId = randomBytes(32).toString("base64url");
  const sessionHash = hashSessionId(sessionId);
  const sessionExpiresAt = new Date(Date.now() + SESSION_MAX_AGE_SECONDS * 1000);
  const encryptedPayload = encrypt(payload);
  const sql = database();

  await sql`
    INSERT INTO instagram_sessions
      (session_hash, encrypted_payload, token_expires_at, session_expires_at)
    VALUES
      (${sessionHash}, ${encryptedPayload}, ${tokenExpiresAt.toISOString()}, ${sessionExpiresAt.toISOString()})
    ON CONFLICT (session_hash) DO UPDATE SET
      encrypted_payload = EXCLUDED.encrypted_payload,
      token_expires_at = EXCLUDED.token_expires_at,
      session_expires_at = EXCLUDED.session_expires_at,
      updated_at = NOW()
  `;

  return sessionId;
}

export async function getInstagramSession(sessionId: string | undefined) {
  if (!sessionId || sessionId.length < 40 || sessionId.length > 100) return null;
  const sessionHash = hashSessionId(sessionId);
  const sql = database();
  const rows = await sql`
    SELECT encrypted_payload, token_expires_at
    FROM instagram_sessions
    WHERE session_hash = ${sessionHash}
      AND session_expires_at > NOW()
    LIMIT 1
  `;

  if (!rows.length) return null;
  const row = rows[0] as { encrypted_payload: string; token_expires_at: string | null };
  if (row.token_expires_at && new Date(row.token_expires_at).getTime() <= Date.now()) {
    await deleteInstagramSession(sessionId);
    return null;
  }
  return decrypt(row.encrypted_payload);
}

export async function deleteInstagramSession(sessionId: string | undefined) {
  if (!sessionId || sessionId.length < 40 || sessionId.length > 100) return;
  const sessionHash = hashSessionId(sessionId);
  const sql = database();
  await sql`DELETE FROM instagram_sessions WHERE session_hash = ${sessionHash}`;
}
