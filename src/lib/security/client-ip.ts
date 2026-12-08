// IP del cliente detrás del edge de Railway.
//
// Railway sobrescribe X-Real-IP en cada solicitud que entra por su dominio público: el cliente no puede
// elegir ese valor. Si falta (desarrollo local, otro proxy delante), se usa el valor MÁS A LA DERECHA de
// X-Forwarded-For, que es el que agregó el último proxy. Nunca el primero: ese lo escribe el cliente y
// bastaría cambiarlo en cada intento para saltarse los límites de intentos por IP.

type HeaderBag = { get(name: string): string | null };

const looksLikeIp = (v: string) => /^[0-9a-fA-F:.]{3,45}$/.test(v);

export function ipFromHeaders(h: HeaderBag): string {
  const real = h.get("x-real-ip")?.trim();
  if (real && looksLikeIp(real)) return real;
  const chain = (h.get("x-forwarded-for") ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const last = chain.at(-1);
  return last && looksLikeIp(last) ? last : "unknown";
}
