// Validación de la solicitud antes de gastar en el proveedor.
import { REGION_OPTIONS, type RegionId } from "../src/lib/studio/regions.ts";

export const MAX_BODY_BYTES = 12 * 1024 * 1024;
export const CONSENT_VERSION = "v1";

const MIN_PIXELS = 655_360;
const MAX_PIXELS = 2_100_000; // el navegador envía ~1,3 MP; más solo encarece

/** Lee ancho, alto y si tiene canal alfa de la cabecera IHDR de un PNG. */
export function readPng(bytes: Uint8Array) {
  const signature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (bytes.length < 33 || signature.some((b, i) => bytes[i] !== b)) return null;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  return { width: view.getUint32(16), height: view.getUint32(20), alpha: bytes[25] === 4 || bytes[25] === 6 };
}

export function validSize(width: number, height: number) {
  const pixels = width * height;
  const ratio = width / height;
  return (
    width % 16 === 0 && height % 16 === 0 &&
    pixels >= MIN_PIXELS && pixels <= MAX_PIXELS &&
    ratio >= 1 / 3 && ratio <= 3
  );
}

export function parseRegions(value: unknown): RegionId[] | null {
  if (typeof value !== "string") return null;
  const ids = value.split(",");
  const known: string[] = REGION_OPTIONS.map((r) => r.id);
  if (new Set(ids).size !== ids.length || !ids.every((id) => known.includes(id))) return null;
  return ids as RegionId[];
}

export const validSession = (value: unknown): value is string =>
  typeof value === "string" && /^[0-9a-f-]{36}$/.test(value);
