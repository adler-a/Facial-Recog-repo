# Facial Recognition System

Secure, AI-powered facial recognition for criminal identification. Authorized users capture or upload face images; the system detects faces, extracts embeddings via a pre-trained deep learning model, and matches against a centralized wanted database. Includes authentication, RBAC, audit logging, dashboard, and admin tools.

## Features

- **Face search**: Live camera capture or image upload; automatic face detection, feature extraction, and matching against wanted profiles
- **Match results**: Confidence score, profile info (name, aliases, nationality, alert level, charges), and alert status
- **Security**: JWT authentication, role-based access (admin, officer, viewer), encrypted data in transit (HTTPS), activity audit log
- **Dashboard**: Detection statistics (searches, matches, verified counts, today’s activity)
- **Match history**: List of searches with manual verification (confirm/reject) for officers and admins
- **Wanted list**: CRUD for wanted profiles and add face photos (embeddings) for matching
- **Admin**: User management (create, activate/deactivate)
- **Audit log**: View actions for accountability (admin only)

## Tech Stack

- **Backend**: Python 3.10+, FastAPI, SQLAlchemy (async), DeepFace (Facenet), SQLite/PostgreSQL
- **Frontend**: React 18, TypeScript, Vite, React Router

## Setup

### Backend

1. Create a virtual environment and install dependencies:

```bash
cd backend
python -m venv venv
# Windows:
venv\Scripts\activate
# macOS/Linux:
source venv/bin/activate
pip install -r requirements.txt
```

2. (Optional) Create a `.env` in `backend/`:

```
SECRET_KEY=your-secret-key-use-openssl-rand-hex-32
DATABASE_URL=sqlite+aiosqlite:///./facial_recognition.db
```

3. Create the database and seed an admin user (run from the `backend` directory):

```bash
cd backend
python seed_admin.py
```

4. Run the API:

```bash
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

Default admin: **admin@system.local** / **AdminChangeMe123!** (change after first login.)

### Frontend

1. Install and run:

```bash
cd frontend
npm install
npm run dev
```

2. Open http://localhost:5173. The dev server proxies `/api` to the backend at port 8000.

### Production

- Use HTTPS and set `SECRET_KEY` and a real database (e.g. PostgreSQL via `DATABASE_URL`).
- Build frontend: `cd frontend && npm run build` and serve the `dist/` folder from your web server or the same host as the API.

## API Overview

- `POST /api/auth/login` – Login (email, password) → access + refresh tokens
- `GET /api/auth/me` – Current user (Bearer token)
- `POST /api/face/process` – Upload image (multipart) → match result (confidence, profile if matched)
- `GET /api/dashboard/stats` – Dashboard statistics
- `GET /api/wanted` – List wanted profiles
- `POST /api/wanted` – Create profile (admin/officer)
- `POST /api/wanted/{id}/embeddings` – Add face photo for profile
- `GET /api/matches` – Match history
- `PATCH /api/matches/{id}/verify` – Set verification (admin/officer)
- `GET /api/admin/users` – List users (admin)
- `GET /api/audit` – Audit log (admin)

## Workflow

1. **Image capture** – User opens Capture page, allows camera, and clicks “Capture & search” or uploads an image.
2. **Face detection** – Backend uses DeepFace (OpenCV detector) to detect a face.
3. **Feature extraction** – Facenet (or configured model) produces a face embedding.
4. **Matching** – Embedding is compared to all stored embeddings (L2 distance); best match and confidence are computed.
5. **Result** – UI shows match/no match, confidence, and profile details if matched.
6. **Verification** – Officers/admins can confirm or reject matches in Match History.
7. **Logging** – Each search and important actions are written to the audit log.

## License

Use for authorized law-enforcement or approved purposes only. Ensure compliance with local privacy and biometric regulations.
