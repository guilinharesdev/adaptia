FROM node:20-bookworm-slim AS frontend

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build


FROM python:3.12-slim

WORKDIR /app

COPY adaptia_server/requirements.txt ./adaptia_server/requirements.txt
RUN pip install --no-cache-dir -r adaptia_server/requirements.txt

COPY adaptia_server ./adaptia_server
COPY --from=frontend /app/dist ./dist
COPY --from=frontend /app/adaptia_server/question_keys.json ./adaptia_server/question_keys.json

ENV PYTHONUNBUFFERED=1

CMD ["sh", "-c", "python -m flask --app adaptia_server.server init-db && exec gunicorn adaptia_server.server:app --bind 0.0.0.0:${PORT:-10000}"]
