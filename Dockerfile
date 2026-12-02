FROM node:22-slim AS web
WORKDIR /src
COPY api/app/seed/plans.json api/app/seed/plans.json
COPY web/package.json web/package-lock.json web/
RUN cd web && npm ci
COPY web web
ENV VITE_API_URL=/
RUN cd web && npm run build

FROM python:3.12-slim
WORKDIR /app
COPY api/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY api/app app
COPY --from=web /src/web/dist /app/web
ENV WEB_DIST=/app/web
EXPOSE 8000
CMD ["sh", "-c", "uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000}"]
