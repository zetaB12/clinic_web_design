// Comunicación con el Worker.
import type { ErrorCode } from "../../../worker/api.ts";
import type { RegionId } from "./regions.ts";

export type SimulationError = ErrorCode | "network" | "misaligned";

export class SimError extends Error {
  code: SimulationError;
  constructor(code: SimulationError) {
    super(code);
    this.code = code;
  }
}

export type StudioConfig = { enabled: boolean; turnstileSiteKey?: string };

export async function getConfig(): Promise<StudioConfig> {
  try {
    const res = await fetch("/api/config");
    const config = (await res.json()) as StudioConfig;
    return res.ok && config.enabled ? config : { enabled: false };
  } catch {
    return { enabled: false };
  }
}

// Identificador anónimo de la pestaña, para el límite por sesión.
function sessionId() {
  let id = sessionStorage.getItem("studio-session");
  if (!id) {
    // randomUUID solo existe en HTTPS o localhost.
    id =
      crypto.randomUUID?.() ??
      "10000000-1000-4000-8000-100000000000".replace(/[018]/g, (c) =>
        (Number(c) ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (Number(c) / 4)))).toString(16),
      );
    sessionStorage.setItem("studio-session", id);
  }
  return id;
}

const toPng = (canvas: HTMLCanvasElement) =>
  new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new SimError("bad-request"))), "image/png"),
  );

/** Devuelve la imagen generada como data URL. */
export async function requestSimulation(input: {
  image: HTMLCanvasElement;
  mask: HTMLCanvasElement;
  regions: RegionId[];
  accessCode: string;
  turnstile: string;
  signal: AbortSignal;
}) {
  const body = new FormData();
  body.set("image", await toPng(input.image), "photo.png");
  body.set("mask", await toPng(input.mask), "mask.png");
  body.set("regions", input.regions.join(","));
  body.set("consent", "v1");
  body.set("accessCode", input.accessCode);
  body.set("turnstile", input.turnstile);
  body.set("session", sessionId());

  let res: Response;
  try {
    res = await fetch("/api/simulate", { method: "POST", body, signal: input.signal });
  } catch {
    throw new SimError("network");
  }
  const data = (await res.json().catch(() => null)) as { image?: string; error?: ErrorCode } | null;
  if (!res.ok || !data?.image) throw new SimError(data?.error ?? "provider");
  return `data:image/jpeg;base64,${data.image}`;
}
