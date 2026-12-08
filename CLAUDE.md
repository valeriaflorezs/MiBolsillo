# MiBolsillo — instrucciones para Claude Code

Finanzas personales y de negocio multi-espacio (`/w/[workspaceId]`): movimientos, presupuesto, CAPEX, PyG, deudas y tarjetas, propiedades Airbnb, carga en lote, OCR de comprobantes, administración de plataforma (`/admin`: actividad, uso de IA).
Stack: Next.js 16 · Prisma 7 (cliente en `src/generated/prisma`) · PostgreSQL · Auth.js v5 (Google + usuario/clave solo para VIEWER) · Cloudflare R2 · Docker en Railway.
Documentos: `docs/ARCHITECTURE.md`, `docs/ARQUITECTURA-RAILWAY.md`, `docs/seguridad-gate.md`, `docs/manual-usuario.md`, `docs/manual-sistema.md`.

## Ciclo de trabajo
1. **Plan** corto con archivos y riesgos; si toca permisos, dinero o aislamiento entre workspaces, decirlo antes.
2. **Prueba primero**: unitarias `*.test.ts` junto al código; de integración `*.int.test.ts` (corren con `DATABASE_URL`).
3. **Implementar** en rama `claude/<tema>`, commits en español.
4. **Verificar**: `npm run lint && npm run typecheck && npm test && npm run build`.
5. **Revisar** con el checklist, actualizar `docs/seguridad-gate.md` si cambia un control, y abrir PR.

## Reglas del proyecto
- Toda Server Action pasa por `requireWorkspace(workspaceId, permiso)` y toda página por `pageCtx`. Todo query filtra por `workspaceId`; los IDs relacionados se verifican contra el workspace.
- Permisos en `src/lib/auth/rbac.ts` (ADMIN, OPERATOR, VIEWER). El OPERATOR no ve ingresos, EBITDA ni PyG.
- Dinero en `Decimal`; cálculos financieros en `src/lib/finance/*` con pruebas.
- Cambios que modifican datos quedan en `ActivityLog` vía `run`/`noteAction` (`src/lib/audit.ts`).
- Migraciones nuevas numeradas en `prisma/migrations/NNNN_nombre/`; nunca editar una aplicada.
- Validación con `zod` en cada acción; campos explícitos (nada de `...formData`).

## Seguridad (no negociable)
- IP del cliente solo con `ipFromHeaders()` (`src/lib/security/client-ip.ts`).
- `await rateLimit(clave, máximo, ventana)` en login, subidas, OCR, invitaciones y escrituras masivas (Redis con `REDIS_URL`).
- Renovar una clave incrementa `User.sessionVersion`: las sesiones JWT anteriores dejan de valer.
- Archivos: MIME en lista blanca + magic bytes, nombre UUID, bucket privado, URL prefirmada.
- CSV exportado con neutralización de fórmulas. Nada de `dangerouslySetInnerHTML` (regla ESLint).

## Checklist de revisión del diff
- [ ] ¿Acción sin `requireWorkspace` o query sin `workspaceId`?
- [ ] ¿Permiso correcto según rol (prueba en `rbac.test.ts`)?
- [ ] ¿Límite de intentos en lo nuevo que se pueda abusar?
- [ ] ¿Registro en `ActivityLog`?
- [ ] ¿`seguridad-gate.md` y manuales al día? ¿CI en verde?
