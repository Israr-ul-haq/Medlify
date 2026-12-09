import { createHash, createHmac, randomBytes, randomInt, randomUUID, timingSafeEqual } from "node:crypto";
import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";

const location = process.env.MEDLIFY_REGISTRATION_STORE ?? join(process.cwd(), ".medlify", "registrations.json");
const minute = 60_000;
const day = 24 * 60 * minute;
const codeLifetime = 10 * minute;
const cooldown = minute;
const maxAttempts = 5;

type Registration = {
  name: string;
  email: string;
  hospitalId?: string;
  flowId: string;
  codeDigest: string;
  sentAt: number;
  sends: number[];
  expiresAt: number;
  attempts: number;
  verifiedAt?: number;
};

let pending = Promise.resolve();
const flowId = (token: string) => createHash("sha256").update(token).digest("hex");
const digest = (token: string, code: string) => createHmac("sha256", token).update(code).digest("hex");

async function read(): Promise<Registration[]> {
  try {
    return JSON.parse(await readFile(location, "utf8")) as Registration[];
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw error;
  }
}

function change<T>(operation: (records: Registration[]) => Promise<{ result: T; updated?: Registration[] }>) {
  const task = pending.then(async () => {
    const { result, updated } = await operation(await read());
    if (updated) {
      await mkdir(dirname(location), { recursive: true });
      const temp = `${location}.${randomUUID()}.tmp`;
      try {
        await writeFile(temp, JSON.stringify(updated), { mode: 0o600 });
        await rename(temp, location);
      } finally {
        await rm(temp, { force: true });
      }
    }
    return result;
  });
  pending = task.then(() => {}, () => {});
  return task;
}

export function isLocalEmailPreview() {
  return process.env.NODE_ENV !== "production" && process.env.MEDLIFY_EMAIL_MODE === "console";
}

async function deliverCode(email: string, code: string) {
  if (isLocalEmailPreview()) {
    console.info(`[Medlify local email] To: ${email} | Verification code: ${code}`);
    return;
  }
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.MEDLIFY_EMAIL_FROM;
  if (!apiKey || !from) throw new Error("Email delivery unavailable");
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from, to: [email], subject: "Verify your Medlify email",
      text: `Your Medlify verification code is ${code}. It expires in 10 minutes. If you did not request this code, you can ignore this email.`,
    }),
    signal: AbortSignal.timeout(6000),
    redirect: "error",
  });
  if (!response.ok) throw new Error("Email delivery failed");
}

function recentSends(records: Registration[], email: string, now: number) {
  return records.filter((record) => record.email === email).flatMap((record) => record.sends).filter((sent) => sent > now - day);
}

async function issue(record: Registration, token: string, now: number) {
  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  await deliverCode(record.email, code);
  return { ...record, codeDigest: digest(token, code), sentAt: now, sends: [...record.sends.filter((sent) => sent > now - day), now], expiresAt: now + codeLifetime, attempts: 0 };
}

type IssueResult = { ok: true; token: string } | { ok: false; reason: "wait" | "delivery" | "verified" | "missing" };

export function startRegistration(name: string, email: string, hospitalId?: string): Promise<IssueResult> {
  return change<IssueResult>(async (records) => {
    const now = Date.now();
    const existing = records.find((record) => record.email === email && record.hospitalId === hospitalId);
    if (existing?.verifiedAt) return { result: { ok: false, reason: "verified" } };
    const sends = recentSends(records, email, now);
    if (sends.length >= 5 || sends.some((sent) => sent > now - cooldown)) return { result: { ok: false, reason: "wait" } };
    const token = randomBytes(32).toString("base64url");
    const record = { name, email, hospitalId, flowId: flowId(token), codeDigest: "", sentAt: 0, sends: existing?.sends ?? [], expiresAt: 0, attempts: 0 };
    try {
      const issued = await issue(record, token, now);
      return { result: { ok: true, token }, updated: [...records.filter((item) => item !== existing), issued] };
    } catch {
      return { result: { ok: false, reason: "delivery" } };
    }
  });
}

export function resendRegistration(token: string, hospitalId?: string): Promise<IssueResult> {
  return change<IssueResult>(async (records) => {
    const record = records.find((item) => item.flowId === flowId(token));
    if (!record || (hospitalId && record.hospitalId !== hospitalId)) return { result: { ok: false, reason: "missing" } };
    if (record.verifiedAt) return { result: { ok: false, reason: "verified" } };
    const now = Date.now();
    const sends = recentSends(records, record.email, now);
    if (sends.length >= 5 || sends.some((sent) => sent > now - cooldown)) return { result: { ok: false, reason: "wait" } };
    try {
      const issued = await issue(record, token, now);
      return { result: { ok: true, token }, updated: records.map((item) => item === record ? issued : item) };
    } catch {
      return { result: { ok: false, reason: "delivery" } };
    }
  });
}

type VerifyResult = "verified" | "incorrect" | "expired" | "locked" | "missing";

export function verifyRegistration(token: string, code: string, hospitalId?: string): Promise<VerifyResult> {
  return change<VerifyResult>(async (records) => {
    const record = records.find((item) => item.flowId === flowId(token));
    if (!record || (hospitalId && record.hospitalId !== hospitalId)) return { result: "missing" };
    if (record.verifiedAt) return { result: "verified" };
    if (record.expiresAt <= Date.now()) return { result: "expired" };
    if (record.attempts >= maxAttempts) return { result: "locked" };
    const match = timingSafeEqual(Buffer.from(record.codeDigest, "hex"), Buffer.from(digest(token, code), "hex"));
    const next = match ? { ...record, verifiedAt: Date.now(), codeDigest: "" } : { ...record, attempts: record.attempts + 1 };
    return {
      result: match ? "verified" : next.attempts >= maxAttempts ? "locked" : "incorrect",
      updated: records.map((item) => item === record ? next : item),
    };
  });
}

export async function readRegistration(token: string, hospitalId?: string) {
  const record = (await read()).find((item) => item.flowId === flowId(token));
  if (!record || (hospitalId && record.hospitalId !== hospitalId)) return undefined;
  return { email: record.email, hospitalId: record.hospitalId, verified: Boolean(record.verifiedAt), expiresAt: record.expiresAt, sentAt: record.sentAt };
}
