// Límite de intentos por ventana fija de tiempo.
//
// Con REDIS_URL (servicio Redis de Railway, por red privada) el conteo se comparte entre réplicas y no se
// pierde en cada despliegue. Sin REDIS_URL, o si Redis no responde, se cuenta en la memoria del proceso,
// que es válido mientras el servicio tenga una sola réplica.
import Redis from "ioredis";

type Bucket = { count: number; resetAt: number };

const memory = new Map<string, Bucket>();
const g = globalThis as unknown as { __rateLimitRedis?: Redis | null };
const PREFIX = "rl:";

function redis(): Redis | null {
  if (g.__rateLimitRedis !== undefined) return g.__rateLimitRedis;
  const url = process.env.REDIS_URL;
  if (!url) return (g.__rateLimitRedis = null);
  // family 0: la red privada de Railway (*.railway.internal) resuelve por IPv6.
  const client = new Redis(url, { family: 0, connectTimeout: 2000, maxRetriesPerRequest: 1, enableOfflineQueue: false });
  client.on("error", (e) => console.error("[rate-limit] Redis no disponible, se usa memoria:", e.message));
  return (g.__rateLimitRedis = client);
}

function memoryBucket(key: string, now: number): Bucket | undefined {
  const b = memory.get(key);
  if (b && b.resetAt <= now) {
    memory.delete(key);
    return undefined;
  }
  return b;
}

function sweep(now: number) {
  if (memory.size < 5000) return;
  for (const [k, b] of memory) if (b.resetAt <= now) memory.delete(k);
}

async function withRedis<T>(fn: (r: Redis) => Promise<T>): Promise<T | undefined> {
  const r = redis();
  if (!r || r.status !== "ready") return undefined;
  try {
    return await fn(r);
  } catch (e) {
    console.error("[rate-limit] fallo en Redis, se usa memoria:", e instanceof Error ? e.message : e);
    return undefined;
  }
}

/** Registra un intento. Devuelve true si con este intento se superó el máximo dentro de la ventana. */
export async function hit(key: string, max: number, windowMs: number): Promise<boolean> {
  const viaRedis = await withRedis(async (r) => {
    const k = PREFIX + key;
    const res = await r.multi().incr(k).pexpire(k, windowMs, "NX").exec();
    return Number(res?.[0]?.[1] ?? 0) > max;
  });
  if (viaRedis !== undefined) return viaRedis;

  const now = Date.now();
  sweep(now);
  const b = memoryBucket(key, now) ?? { count: 0, resetAt: now + windowMs };
  b.count++;
  memory.set(key, b);
  return b.count > max;
}

/** Consulta sin registrar: true si ya se alcanzó el máximo. */
export async function isBlocked(key: string, max: number): Promise<boolean> {
  const viaRedis = await withRedis(async (r) => Number((await r.get(PREFIX + key)) ?? 0) >= max);
  if (viaRedis !== undefined) return viaRedis;
  return (memoryBucket(key, Date.now())?.count ?? 0) >= max;
}

/** Borra el conteo (por ejemplo, después de un ingreso correcto). */
export async function clear(key: string): Promise<void> {
  memory.delete(key);
  await withRedis((r) => r.del(PREFIX + key));
}
