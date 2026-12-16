import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import crypto from "node:crypto";
import { one, q } from "./db";
import { sendCode } from "./email";
import { clientIp } from "./guard";

export type Role =
  | "student" | "faculty" | "advisor" | "counselor" | "doctor" | "dentist"
  | "librarian" | "security" | "company" | "disability" | "admin";

export interface SessionUser {
  id: number;
  email: string;
  name_ar: string;
  name_en: string;
  /** Primary role — decides the landing page and the sidebar. */
  role: Role;
  /** Every role this person holds (one person can be faculty and advisor). */
  roles: Role[];
  status: string;
}

const COOKIE = "murshid_session";
const SESSION_DAYS = 14;
const secret = () => new TextEncoder().encode(process.env.AUTH_SECRET || "dev-secret-change-me-dev-secret-change-me");

// ---------------------------------------------------------------- sessions
async function issue(userId: number, sessionVersion: number) {
  const token = await new SignJWT({ uid: userId, sv: sessionVersion })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DAYS}d`)
    .sign(secret());
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_DAYS * 86400,
  });
}

export async function startSession(userId: number): Promise<SessionUser | null> {
  const u = await one<{ session_version: number }>("select session_version from users where id=$1", [userId]);
  if (!u) return null;
  await q("update users set last_login_at = now() where id=$1", [userId]);
  await issue(userId, u.session_version ?? 1);
  return loadUser(userId);
}

export async function logout() {
  (await cookies()).delete(COOKIE);
}

/** Invalidates every existing session for this user (password-less "sign out everywhere"). */
export async function revokeSessions(userId: number) {
  await q("update users set session_version = coalesce(session_version,1) + 1 where id=$1", [userId]);
}

async function loadUser(id: number): Promise<SessionUser | null> {
  const u = await one<any>(
    "select id, email, name_ar, name_en, role, coalesce(status,'active') as status from users where id=$1",
    [id]
  );
  if (!u) return null;
  const extra = await q<{ role: string }>("select role from user_roles where user_id=$1", [id]);
  const roles = Array.from(new Set<string>([u.role, ...extra.map((r) => r.role)])) as Role[];
  return { ...u, roles };
}

export async function getUser(): Promise<SessionUser | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret());
    const id = Number(payload.uid);
    const row = await one<{ session_version: number; status: string }>(
      "select coalesce(session_version,1) as session_version, coalesce(status,'active') as status from users where id=$1",
      [id]
    );
    if (!row) return null;
    if (Number(payload.sv ?? 1) !== row.session_version) return null; // revoked
    if (row.status === "suspended") return null;
    return loadUser(id);
  } catch {
    return null;
  }
}

function allowed(u: SessionUser, roles?: Role[]) {
  if (!roles || roles.length === 0) return true;
  if (u.roles.includes("admin")) return true;
  return u.roles.some((r) => roles.includes(r));
}

/** For pages: redirects to /login when not signed in or role not allowed. */
export async function requireUser(roles?: Role[]): Promise<SessionUser> {
  const u = await getUser();
  if (!u) redirect("/login");
  if (!allowed(u, roles)) redirect("/dashboard?denied=1");
  return u;
}

/** For API routes: returns the user or throws a Response. */
export async function apiUser(roles?: Role[]): Promise<SessionUser> {
  const u = await getUser();
  if (!u) throw new Response(JSON.stringify({ error: "unauthorized" }), { status: 401 });
  if (!allowed(u, roles)) throw new Response(JSON.stringify({ error: "forbidden" }), { status: 403 });
  return u;
}

// ---------------------------------------------------------------- one-time codes
const CODE_TTL_MIN = 10;
const MAX_ATTEMPTS = 5;

const hashCode = (email: string, code: string) =>
  crypto.createHash("sha256").update(`${email.trim().toLowerCase()}:${code}:${process.env.AUTH_SECRET || "dev"}`).digest("hex");

export type CodePurpose = "login" | "register" | "invite";

/**
 * Issues a 6-digit code and emails it. The code itself is never stored —
 * only a salted hash, so a database leak cannot be replayed.
 */
export async function requestCode(
  email: string,
  purpose: CodePurpose,
  payload: Record<string, unknown> = {}
): Promise<{ ok: true; devCode?: string } | { ok: false; error: string }> {
  const addr = email.trim().toLowerCase();
  const code = String(crypto.randomInt(0, 1_000_000)).padStart(6, "0");
  await q("update auth_codes set consumed = true where lower(email)=$1 and consumed = false", [addr]);
  await q(
    `insert into auth_codes (email, code_hash, purpose, payload, expires_at, ip)
     values ($1,$2,$3,$4, now() + ($5 || ' minutes')::interval, $6)`,
    [addr, hashCode(addr, code), purpose, JSON.stringify(payload), String(CODE_TTL_MIN), await clientIp()]
  );
  const sent = await sendCode(addr, code, purpose);
  if (!sent.ok) return { ok: false, error: "تعذّر إرسال البريد. حاول بعد قليل." };
  // In development (no mail provider) the code is returned so the flow stays testable.
  return { ok: true, ...((sent as any).dev ? { devCode: code } : {}) };
}

export async function verifyCode(
  email: string,
  code: string,
  purpose: CodePurpose
): Promise<{ ok: true; payload: any } | { ok: false; error: string }> {
  const addr = email.trim().toLowerCase();
  const row = await one<any>(
    `select * from auth_codes where lower(email)=$1 and purpose=$2 and consumed=false
     order by id desc limit 1`,
    [addr, purpose]
  );
  if (!row) return { ok: false, error: "لا يوجد رمز نشط. اطلب رمزًا جديدًا." };
  if (new Date(row.expires_at).getTime() < Date.now()) {
    await q("update auth_codes set consumed=true where id=$1", [row.id]);
    return { ok: false, error: "انتهت صلاحية الرمز. اطلب رمزًا جديدًا." };
  }
  if ((row.attempts ?? 0) >= MAX_ATTEMPTS) {
    await q("update auth_codes set consumed=true where id=$1", [row.id]);
    return { ok: false, error: "تجاوزت عدد المحاولات. اطلب رمزًا جديدًا." };
  }
  const given = hashCode(addr, String(code).trim());
  if (!crypto.timingSafeEqual(Buffer.from(given), Buffer.from(row.code_hash))) {
    await q("update auth_codes set attempts = attempts + 1 where id=$1", [row.id]);
    const left = MAX_ATTEMPTS - (row.attempts ?? 0) - 1;
    return { ok: false, error: `رمز غير صحيح. المحاولات المتبقية: ${left}` };
  }
  await q("update auth_codes set consumed=true where id=$1", [row.id]);
  let payload: any = {};
  try { payload = typeof row.payload === "string" ? JSON.parse(row.payload) : row.payload || {}; } catch {}
  return { ok: true, payload };
}

// ---------------------------------------------------------------- misc
export function homeFor(role: Role): string {
  return (
    {
      student: "/dashboard",
      faculty: "/faculty",
      advisor: "/advisor",
      counselor: "/health",
      doctor: "/health",
      dentist: "/health",
      librarian: "/library/admin",
      security: "/security",
      company: "/partners",
      disability: "/accessibility/admin",
      admin: "/admin",
    } as const
  )[role];
}

export const ROLE_LABELS: Record<Role, [string, string]> = {
  student: ["طالب/ة", "Student"],
  faculty: ["عضو هيئة تدريس", "Faculty"],
  advisor: ["مرشد أكاديمي", "Academic advisor"],
  counselor: ["مرشد نفسي", "Counsellor"],
  doctor: ["طبيب عام", "General practitioner"],
  dentist: ["طبيب أسنان", "Dentist"],
  librarian: ["أمين مكتبة", "Librarian"],
  security: ["الأمن والسلامة", "Campus security"],
  company: ["منشأة", "Organization"],
  disability: ["خدمات ذوي الإعاقة", "Disability services"],
  admin: ["مدير النظام", "System admin"],
};
