## Overkill Setup Summary

This repository is containerized and instrumented for strong DX and CI.

- Dockerized backend (Flask) and frontend (React) with `docker-compose`.
- Pre-commit with Black, Ruff, isort, MyPy, Bandit.
- ESLint + Prettier for frontend.
- GitHub Actions CI: lint, type-check, Docker build for backend; lint and build for frontend.
- Devcontainer for one-click containerized development in VS Code / Codespaces.

### Quickstart (Docker)

```bash
cp .env.example .env  # set variables if needed
docker-compose up --build
```

Services:
- Backend: http://localhost:8080
- Frontend: http://localhost:3000

### Local Dev (No Docker)

Backend:
```bash
python -m venv venv && source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt
python backend/main.py
```

Frontend:
```bash
cd frontend
npm ci
npm start
```

### Git Hooks

```bash
pip install pre-commit && pre-commit install
```

### Design Choices

- Slim Python image with only necessary system deps (ffmpeg, OpenCV runtime).
- `docker-compose` binds source for live reload in containers.
- CI keeps gates light but relevant for a product engineer workflow.

