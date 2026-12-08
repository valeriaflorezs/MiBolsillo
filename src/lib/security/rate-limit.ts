// Límite de intentos por ventana fija. Con REDIS_URL se comparte entre réplicas y no se reinicia en cada
// despliegue; sin Redis (o si no responde) se cuenta en memoria, válido con una sola réplica. Ver rate-limit-store.ts.
import { hit } from "./rate-limit-store";

/** Registra un intento; lanza "RATE_LIMITED" si se superó el máximo dentro de la ventana. */
export async function rateLimit(key: string, limit: number, windowMs: number): Promise<void> {
  if (await hit(key, limit, windowMs)) throw new Error("RATE_LIMITED");
}
