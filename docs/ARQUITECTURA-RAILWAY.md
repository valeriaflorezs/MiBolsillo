# Arquitectura en Railway

MiBolsillo sigue siendo **un monolito Next.js** (interfaz + Server Actions + rutas API en el mismo servicio), pero ya no vive solo: lo rodean servicios especializados, cada uno en la red privada de Railway.

```mermaid
flowchart LR
  U[Usuarios] -->|HTTPS| E[Edge de Railway<br/>dominio propio + TLS]
  E --> W[web<br/>Next.js · réplicas 1-2]
  W -->|red privada| P[(Postgres<br/>sin TCP público)]
  W -->|red privada| R[(Redis<br/>límites de intentos)]
  W -->|S3 firmado| B[(Bucket<br/>archivos privados)]
  C[backup<br/>cron diario] -->|pg_dump| P
  C -->|solo escritura| BK[(Bucket de respaldos)]
```

## Servicios

| Servicio | Qué hace | Configuración |
|---|---|---|
| `web` | La app. Se despliega desde `main` solo si el CI pasa. | `railway.json` (healthcheck `/api/health`, reinicio ante fallos, superposición en despliegues) |
| `Postgres` | Datos. | Plantilla de Railway. **Quitar el TCP Proxy público** (Settings → Networking) y usar `${{Postgres.DATABASE_URL}}`, que va por `postgres.railway.internal`. Activar *Backups* del volumen si el plan lo permite. |
| `Redis` | Contadores de límite de intentos (login, enlaces del portal, cargas). Si se cae, la app sigue con conteo en memoria. | Plantilla de Railway, sin dominio público. En `web`: `REDIS_URL=${{Redis.REDIS_URL}}`. |
| `Bucket` | Archivos privados (Railway Buckets o Cloudflare R2). Nunca públicos: la app entrega URLs firmadas de corta duración. | Variables `R2_*` / `AWS_*` según la app. |
| `backup` | `pg_dump` diario a un bucket aparte (03:00 hora Colombia). | Nuevo servicio desde este mismo repo → Settings → *Config file path* = `ops/backup/railway.json`. Variables en `ops/backup/backup.sh`. Regla de ciclo de vida de 30 días en el bucket. |

### ¿Por qué no separar frontend y backend?

Con Server Actions, Next.js ya separa lo que corre en el servidor de lo que llega al navegador: los secretos y las consultas nunca salen del servicio `web`. Partirlo en dos servicios agregaría una API pública más que proteger (CORS, autenticación entre servicios, versiones) sin ganar seguridad. Lo que sí se separa es todo lo que tiene otro ciclo de vida: datos, caché, archivos y tareas programadas. Si algún día hay trabajo pesado (OCR, correos masivos, reportes), va a un servicio `worker` que lee una cola en Redis, no a un backend aparte.

## Entornos

- **production**: rama `main`, dominio propio.
- **staging** (recomendado): Railway → *Environments* → duplicar `production` sin datos. Activar *PR Environments* para probar cada PR con su propia base.
- En `web` → Settings → Source: activar **Wait for CI** para que un CI rojo no despliegue.

## Lista de seguridad del proyecto en Railway

- [ ] 2FA en la cuenta de Railway y en GitHub.
- [ ] Postgres y Redis **sin** dominio ni TCP Proxy público.
- [ ] Variables secretas marcadas como *sealed* (no se pueden leer después de guardarlas).
- [ ] `SESSION_SECRET` / `AUTH_SECRET` generados con `${{secret(48)}}`, distintos por entorno.
- [ ] Credenciales del bucket de respaldos con permiso solo de escritura; las de la app, solo sobre su bucket.
- [ ] `APP_URL`/`SITE_URL` con el dominio final (los enlaces no dependen de la cabecera Host).
- [ ] Restaurar un respaldo en staging una vez al trimestre: `pg_restore --clean --no-owner -d "$DATABASE_URL" archivo.dump`.
- [ ] Alertas de despliegue fallido y de uso en Railway → Project Settings → Notifications.

## Variables nuevas

| Variable | Dónde | Valor |
|---|---|---|
| `REDIS_URL` | `web` | `${{Redis.REDIS_URL}}` |
| `DATABASE_URL`, `BACKUP_BUCKET`, `AWS_ENDPOINT_URL`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY` | `backup` | ver `ops/backup/backup.sh` |
