# datenkrake-charts-api: the Node 22 API and its single Python render worker (the audit pipeline,
# snapshot 2026-09-12). Built on VM 100 by `server/deploy.sh api`.
FROM node:22-bookworm-slim AS node

FROM python:3.11-slim-bookworm
COPY --from=node /usr/local/bin/node /usr/local/bin/node
# The versions of .venv-analysis on the PC the audit charts were drawn with.
RUN pip install --no-cache-dir "pandas==3.0.5" "numpy==2.4.6" "matplotlib==3.11.2" "pyarrow==25.0.1" "pillow==12.3.0" \
 && groupadd -g 10001 dkcharts && useradd -u 10001 -g 10001 -M -d /tmp -s /usr/sbin/nologin dkcharts
WORKDIR /app
COPY server.mjs render_worker.py ./
USER 10001:10001
ENV NODE_ENV=production PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 MPLCONFIGDIR=/tmp/mpl HOME=/tmp
CMD ["node", "--disable-warning=ExperimentalWarning", "/app/server.mjs"]
