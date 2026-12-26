FROM node:24-alpine AS frontend
WORKDIR /web
COPY package*.json ./
RUN npm ci
COPY *.jsx *.css *.mjs index.html ./
RUN npm run build

FROM python:3.14-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY main.py engine.py cases.json offers.json offline.* ./
COPY --from=frontend /web/dist dist
USER 10001
EXPOSE 8000
CMD ["sh","-c","exec uvicorn main:app --host 0.0.0.0 --port ${PORT:-8000}"]
