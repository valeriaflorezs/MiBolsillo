import type { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface Session {
    user: { id: string; sv: number } & DefaultSession["user"];
  }
}
declare module "next-auth/jwt" {
  interface JWT {
    uid?: string;
    /** Versión de sesión del usuario al iniciar sesión; si en la base es mayor, la sesión se revocó. */
    sv?: number;
  }
}
