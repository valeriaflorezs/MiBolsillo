-- Versión de sesión: al renovar la clave de una cuenta se incrementa y las sesiones JWT ya emitidas dejan de valer.
ALTER TABLE "User" ADD COLUMN "sessionVersion" INTEGER NOT NULL DEFAULT 0;
