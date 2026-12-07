import { NextResponse } from "next/server";
import { appendFile, mkdir, readFile, stat } from "node:fs/promises";
import path from "node:path";
import { clientIp } from "@/lib/clientIp";
import { backupDir } from "@/lib/leadBackupDir.mjs";

/**
 * Anonymous contact-click counter (2026-12-07).
 *
 * GA4 only reports visitors who accept the cookie banner, so a WhatsApp click
 * from anyone who declined never shows up anywhere. This counts the three
 * direct-contact actions for every visitor: which action, on which page, on
 * which day. Nothing else is stored: no IP, no cookie, no visitor id, no user
 * agent. The IP is used only in memory, for the rate limit below.
 *
 * Stored as one JSON line per click on the server, outside the app folder
 * (the same directory as the lead backup, so it survives deploys). Performo
 * was not used because its repo had unpublished work in progress at the time.
 *
 * GET returns the totals, and only with the same key the server already uses
 * for Performo. `export-seo-snapshot.mjs` in Performo reads it.
 */

const FILE = "contact-actions.jsonl";
const ACTIONS = new Set(["whatsapp", "phone", "email"]);
const PATH_FORMAT = /^\/[a-z0-9\-\/]{0,200}$/i;
const ALLOWED_ORIGINS = new Set(["https://bilalshafqat.com", "https://www.bilalshafqat.com"]);
// A small file by design: a click is about 60 bytes, so 5 MB is tens of
// thousands of clicks. Past that, something is posting junk; stop writing.
const MAX_FILE_BYTES = 5 * 1024 * 1024;
const BOT_AGENT = /bot|crawl|spider|headless|lighthouse|preview|python|curl|wget|puppeteer|playwright/i;

// 20 recorded clicks per address per 10 minutes, in memory, per instance.
const WINDOW_MS = 10 * 60_000;
const PER_WINDOW = 20;
const seen = new Map<string, { start: number; count: number }>();

function allowed(ip: string): boolean {
  const now = Date.now();
  const entry = seen.get(ip);
  if (!entry || now - entry.start > WINDOW_MS) {
    if (seen.size > 5_000) seen.clear();
    seen.set(ip, { start: now, count: 1 });
    return true;
  }
  entry.count += 1;
  return entry.count <= PER_WINDOW;
}

const file = () => path.join(backupDir(), FILE);
const dubaiDay = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dubai" }).format(d);
const noContent = () => new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });

export async function POST(request: Request) {
  // Every outcome answers 204, so nothing tells a sender what was refused.
  const origin = request.headers.get("origin");
  if (origin && !ALLOWED_ORIGINS.has(origin) && process.env.NODE_ENV === "production") return noContent();
  if (BOT_AGENT.test(request.headers.get("user-agent") || "")) return noContent();
  if (!allowed(clientIp(request))) return noContent();

  // sendBeacon posts text/plain, so the body is parsed by hand.
  const raw = (await request.text().catch(() => "")).slice(0, 500);
  let body: { a?: unknown; p?: unknown } | null = null;
  try {
    body = JSON.parse(raw);
  } catch {
    return noContent();
  }
  const action = typeof body?.a === "string" ? body.a : "";
  const page = typeof body?.p === "string" ? body.p : "";
  if (!ACTIONS.has(action) || !PATH_FORMAT.test(page)) return noContent();

  try {
    const target = file();
    const size = await stat(target).then((s) => s.size).catch(() => 0);
    if (size > MAX_FILE_BYTES) return noContent();
    await mkdir(path.dirname(target), { recursive: true });
    await appendFile(target, JSON.stringify({ d: dubaiDay(new Date()), a: action, p: page }) + "\n");
  } catch {
    // A missed count is not worth failing a visitor's click over.
  }
  return noContent();
}

export async function GET(request: Request) {
  const key = process.env.CRM_LEAD_API_KEY;
  if (!key || request.headers.get("x-api-key") !== key) {
    return NextResponse.json({ message: "Not found" }, { status: 404 });
  }

  const days = Math.min(Math.max(Number(new URL(request.url).searchParams.get("days")) || 90, 1), 400);
  const since = dubaiDay(new Date(Date.now() - (days - 1) * 86_400_000));

  const text = await readFile(file(), "utf8").catch(() => "");
  const byAction: Record<string, number> = {};
  const byPage: Record<string, Record<string, number>> = {};
  const byDay: Record<string, number> = {};
  let total = 0;
  for (const line of text.split("\n")) {
    if (!line) continue;
    let row: { d: string; a: string; p: string };
    try {
      row = JSON.parse(line);
    } catch {
      continue;
    }
    if (row.d < since) continue;
    total += 1;
    byAction[row.a] = (byAction[row.a] || 0) + 1;
    byDay[row.d] = (byDay[row.d] || 0) + 1;
    byPage[row.p] = byPage[row.p] || {};
    byPage[row.p][row.a] = (byPage[row.p][row.a] || 0) + 1;
  }

  return NextResponse.json(
    { since, days, total, byAction, byPage, byDay },
    { headers: { "Cache-Control": "no-store" } },
  );
}
