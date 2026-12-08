# Servicio cron de respaldo: pg_dump diario de Postgres hacia un bucket S3 compatible (Railway Buckets o Cloudflare R2).
# pg_dump 18 puede respaldar servidores 13 a 18.
FROM postgres:18-alpine
RUN apk add --no-cache aws-cli
COPY ops/backup/backup.sh /usr/local/bin/backup.sh
RUN chmod +x /usr/local/bin/backup.sh
USER postgres
CMD ["/usr/local/bin/backup.sh"]
