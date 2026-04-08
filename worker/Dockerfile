FROM python:3.12-slim AS builder
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

FROM python:3.12-slim
WORKDIR /app
ENV PYTHONUNBUFFERED=1
RUN useradd -m -u 1001 app
COPY --from=builder /usr/local/lib/python3.12 /usr/local/lib/python3.12
COPY --from=builder /usr/local/bin /usr/local/bin
COPY worker.py ./worker.py
USER app
HEALTHCHECK --interval=30s --timeout=5s --retries=3 CMD python -c "import os,redis; redis.Redis.from_url(os.getenv('REDIS_URL')).ping()" || exit 1
CMD ["python", "worker.py"]
