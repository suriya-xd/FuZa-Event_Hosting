# FuZa Football Backend API (FastAPI + uv) ⚽

High-performance Python backend for the FuZa Football platform managed with `uv`.

## Running with uv

```bash
# Sync dependencies
uv sync

# Run development server (python -m avoids Windows App Control block on .exe stubs)
uv run python -m uvicorn app.main:app --reload --port 8000

# Run automated tests
uv run python -m pytest tests -v
```
