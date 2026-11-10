# Use official Python base image
FROM python:3.11-slim

# Install uv from the official Astral image, pinned to a known release
COPY --from=ghcr.io/astral-sh/uv:0.9.7 /uv /uvx /bin/

WORKDIR /app

# Set environment variables
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    UV_SYSTEM_PYTHON=1 \
    UV_PROJECT_ENVIRONMENT=/app/.venv \
    TRUSTED_PROXY_HOPS=1 \
    PORT=8000

# Install dependencies using uv.lock for fast, reproducible builds
COPY pyproject.toml uv.lock ./
RUN uv sync --frozen --no-dev --no-cache

# Copy application source code (.dockerignore keeps .env, backups and caches out)
COPY app ./app
COPY scripts ./scripts

# Run as an unprivileged user; it only needs to write the layout cache in app/data.
RUN useradd --create-home --uid 10001 fuza \
    && mkdir -p /app/app/data \
    && chown -R fuza:fuza /app/app/data
USER fuza

EXPOSE 8000

CMD ["sh", "-c", "/app/.venv/bin/uvicorn app.main:app --host 0.0.0.0 --port ${PORT}"]
