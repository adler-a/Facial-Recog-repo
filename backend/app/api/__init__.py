from fastapi import APIRouter
from app.api import auth, face, wanted, matches, dashboard, admin, audit

api_router = APIRouter(prefix="/api")

api_router.include_router(auth.router, prefix="/auth", tags=["auth"])
api_router.include_router(face.router, prefix="/face", tags=["face"])
api_router.include_router(wanted.router, prefix="/wanted", tags=["wanted"])
api_router.include_router(matches.router, prefix="/matches", tags=["matches"])
api_router.include_router(dashboard.router, prefix="/dashboard", tags=["dashboard"])
api_router.include_router(admin.router, prefix="/admin", tags=["admin"])
api_router.include_router(audit.router, prefix="/audit", tags=["audit"])
