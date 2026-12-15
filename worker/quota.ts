// Límites de uso (lógica pura). Protegen el saldo de la API.

export type Limits = { session: number; ipDay: number; globalDay: number; badCodeDay: number };

export type DayUsage = {
  day: string;
  total: number;
  ip: Record<string, number>;
  sid: Record<string, number>;
  bad: Record<string, number>;
  /** Simulaciones en curso: sid -> hora en que caduca el bloqueo. */
  busy: Record<string, number>;
};

export type Refusal = "busy" | "session" | "ip" | "global";

const BUSY_MS = 3 * 60_000;

export const emptyUsage = (day: string): DayUsage => ({ day, total: 0, ip: {}, sid: {}, bad: {}, busy: {} });

export const dayOf = (now: number) => new Date(now).toISOString().slice(0, 10);

const today = (usage: DayUsage | undefined, now: number) =>
  usage && usage.day === dayOf(now) ? usage : emptyUsage(dayOf(now));

/** Reserva un intento antes de llamar al proveedor. Modifica una copia. */
export function reserve(prev: DayUsage | undefined, ip: string, sid: string, now: number, limits: Limits) {
  const usage = structuredClone(today(prev, now));
  let refusal: Refusal | null = null;
  if ((usage.busy[sid] ?? 0) > now) refusal = "busy";
  else if ((usage.sid[sid] ?? 0) >= limits.session) refusal = "session";
  else if ((usage.ip[ip] ?? 0) >= limits.ipDay) refusal = "ip";
  else if (usage.total >= limits.globalDay) refusal = "global";
  else {
    usage.total++;
    usage.ip[ip] = (usage.ip[ip] ?? 0) + 1;
    usage.sid[sid] = (usage.sid[sid] ?? 0) + 1;
    usage.busy[sid] = now + BUSY_MS;
  }
  return { usage, refusal };
}

/** Libera el bloqueo y, si el proveedor no generó nada, devuelve el intento. */
export function finish(prev: DayUsage | undefined, ip: string, sid: string, now: number, refund: boolean) {
  const usage = structuredClone(today(prev, now));
  delete usage.busy[sid];
  if (refund && usage.sid[sid]) {
    usage.total--;
    usage.ip[ip]--;
    usage.sid[sid]--;
  }
  return usage;
}

/** Con demasiados códigos erróneos, la IP queda fuera el resto del día. */
export const isBlocked = (prev: DayUsage | undefined, ip: string, now: number, limits: Limits) =>
  (today(prev, now).bad[ip] ?? 0) >= limits.badCodeDay;

/** Cuenta códigos de acceso erróneos para frenar intentos a ciegas. */
export function badCode(prev: DayUsage | undefined, ip: string, now: number, limits: Limits) {
  const usage = structuredClone(today(prev, now));
  usage.bad[ip] = Math.min((usage.bad[ip] ?? 0) + 1, limits.badCodeDay);
  return usage;
}
