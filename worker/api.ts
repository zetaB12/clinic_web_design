// API del Studio. No registra ni guarda imágenes.
import { buildPrompt } from "./prompts.ts";
import type { Limits, Refusal } from "./quota.ts";
import { CONSENT_VERSION, MAX_BODY_BYTES, parseRegions, readPng, validSession, validSize } from "./validate.ts";

export interface LimiterStub {
  reserve(ip: string, sid: string, limits: Limits): Promise<Refusal | null>;
  finish(ip: string, sid: string, refund: boolean): Promise<void>;
  isBlocked(ip: string, limits: Limits): Promise<boolean>;
  badCode(ip: string, limits: Limits): Promise<void>;
}

export interface Env {
  OPENAI_API_KEY?: string;
  TURNSTILE_SECRET?: string;
  TURNSTILE_SITE_KEY?: string;
  STUDIO_ACCESS_CODE?: string;
  OPENAI_MODEL: string;
  OPENAI_QUALITY: string;
  /** Solo para pruebas locales con un proveedor simulado. */
  OPENAI_BASE_URL?: string;
  LIMIT_SESSION: string;
  LIMIT_IP_DAY: string;
  LIMIT_GLOBAL_DAY: string;
}

const UPSTREAM_TIMEOUT_MS = 170_000;

export type ErrorCode =
  | "not-configured" | "bad-request" | "consent" | "access-code" | "blocked" | "human-check"
  | "limit-busy" | "limit-session" | "limit-ip" | "limit-global"
  | "rejected" | "provider-busy" | "provider" | "timeout" | "not-found";

const json = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

const fail = (error: ErrorCode, status: number) => json({ error }, status);

const configured = (env: Env) =>
  Boolean(env.OPENAI_API_KEY && env.TURNSTILE_SECRET && env.TURNSTILE_SITE_KEY && env.STUDIO_ACCESS_CODE);

async function sha256(text: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

async function humanCheck(env: Env, token: string, ip: string) {
  const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "POST",
    body: new URLSearchParams({ secret: env.TURNSTILE_SECRET!, response: token, remoteip: ip }),
    signal: AbortSignal.timeout(10_000),
  });
  return ((await res.json()) as { success?: boolean }).success === true;
}

const log = (data: Record<string, unknown>) => console.log(JSON.stringify(data));

async function simulate(request: Request, env: Env, limiter: LimiterStub) {
  // Solo desde nuestra propia web.
  const site = request.headers.get("Sec-Fetch-Site");
  if (site && site !== "same-origin") return fail("bad-request", 403);
  if (Number(request.headers.get("Content-Length") ?? Infinity) > MAX_BODY_BYTES) return fail("bad-request", 413);

  const form = await request.formData().catch(() => null);
  if (!form) return fail("bad-request", 400);

  const limits: Limits = {
    session: Number(env.LIMIT_SESSION),
    ipDay: Number(env.LIMIT_IP_DAY),
    globalDay: Number(env.LIMIT_GLOBAL_DAY),
    badCodeDay: 10,
  };
  const address = request.headers.get("CF-Connecting-IP") ?? "local";
  const ip = await sha256(`${new Date().toISOString().slice(0, 10)}|${address}|${env.STUDIO_ACCESS_CODE}`);

  // Se comparan las huellas para no filtrar el código por tiempos de respuesta.
  const code = String(form.get("accessCode") ?? "");
  if (await limiter.isBlocked(ip, limits)) return fail("blocked", 429);
  if ((await sha256(code)) !== (await sha256(env.STUDIO_ACCESS_CODE!))) {
    await limiter.badCode(ip, limits);
    return fail("access-code", 401);
  }

  if (form.get("consent") !== CONSENT_VERSION) return fail("consent", 400);

  const image = form.get("image");
  const mask = form.get("mask");
  const regions = parseRegions(form.get("regions"));
  const sid = form.get("session");
  if (!(image instanceof File) || !(mask instanceof File) || !regions || !validSession(sid))
    return fail("bad-request", 400);

  const picture = readPng(new Uint8Array(await image.arrayBuffer()));
  const area = readPng(new Uint8Array(await mask.arrayBuffer()));
  if (
    !picture || !area || !area.alpha || !validSize(picture.width, picture.height) ||
    picture.width !== area.width || picture.height !== area.height
  )
    return fail("bad-request", 400);

  if (!(await humanCheck(env, String(form.get("turnstile") ?? ""), address).catch(() => false)))
    return fail("human-check", 403);

  const refusal = await limiter.reserve(ip, sid, limits);
  if (refusal) return fail(`limit-${refusal}`, 429);

  const body = new FormData();
  body.set("model", env.OPENAI_MODEL);
  body.set("image[]", image, "photo.png");
  body.set("mask", mask, "mask.png");
  body.set("prompt", buildPrompt(regions));
  body.set("size", `${picture.width}x${picture.height}`);
  body.set("quality", env.OPENAI_QUALITY);
  body.set("n", "1");
  body.set("output_format", "jpeg");
  body.set("output_compression", "92");
  body.set("safety_identifier", (await sha256(sid)).slice(0, 64));

  const started = Date.now();
  let refund = true;
  try {
    const res = await fetch(`${env.OPENAI_BASE_URL ?? "https://api.openai.com/v1"}/images/edits`, {
      method: "POST",
      headers: { Authorization: `Bearer ${env.OPENAI_API_KEY}` },
      body,
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
    });
    const result = (await res.json().catch(() => null)) as {
      data?: { b64_json?: string }[];
      usage?: unknown;
      error?: { code?: string; type?: string; param?: string };
    } | null;
    const picture64 = result?.data?.[0]?.b64_json;
    // Se registran códigos y consumo, nunca el contenido.
    log({
      event: "simulate", status: res.status, ms: Date.now() - started, regions,
      model: env.OPENAI_MODEL, usage: result?.usage, code: result?.error?.code, param: result?.error?.param,
    });
    if (!res.ok) {
      if (res.status === 429) return fail("provider-busy", 503);
      if (result?.error?.code === "moderation_blocked") return fail("rejected", 422);
      return fail("provider", 502);
    }
    refund = false;
    return picture64 ? json({ image: picture64 }) : fail("provider", 502);
  } catch (e) {
    const timeout = e instanceof Error && e.name === "TimeoutError";
    // Si se agotó el tiempo, el proveedor puede haber cobrado igual.
    refund = !timeout;
    log({ event: "simulate", failed: timeout ? "timeout" : "network", ms: Date.now() - started });
    return timeout ? fail("timeout", 504) : fail("provider", 502);
  } finally {
    await limiter.finish(ip, sid, refund);
  }
}

export async function handleApi(request: Request, env: Env, limiter: () => LimiterStub): Promise<Response> {
  const { pathname } = new URL(request.url);
  if (pathname === "/api/config" && request.method === "GET")
    return json(configured(env) ? { enabled: true, turnstileSiteKey: env.TURNSTILE_SITE_KEY } : { enabled: false });
  if (pathname === "/api/simulate" && request.method === "POST")
    return configured(env) ? simulate(request, env, limiter()) : fail("not-configured", 503);
  return fail("not-found", 404);
}
