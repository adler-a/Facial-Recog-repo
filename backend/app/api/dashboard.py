"""Dashboard: detection statistics and monitoring."""
from typing import Annotated
from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from datetime import datetime

from app.database import get_db
from app.models.user import User
from app.models.match import MatchRecord
from app.models.wanted import WantedProfile
from app.core.deps import get_current_user

router = APIRouter()


@router.get("/stats")
async def get_stats(
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
):
    total_searches = await db.scalar(select(func.count(MatchRecord.id)))
    total_matches = await db.scalar(select(func.count(MatchRecord.id)).where(MatchRecord.matched == True))
    total_profiles = await db.scalar(select(func.count(WantedProfile.id)).where(WantedProfile.is_active == True))
    verified_count = await db.scalar(
        select(func.count(MatchRecord.id)).where(MatchRecord.verified == True)
    )
    today = datetime.utcnow().replace(hour=0, minute=0, second=0, microsecond=0)
    searches_today = await db.scalar(
        select(func.count(MatchRecord.id)).where(MatchRecord.created_at >= today)
    )
    matches_today = await db.scalar(
        select(func.count(MatchRecord.id)).where(
            MatchRecord.matched == True,
            MatchRecord.created_at >= today,
        )
    )
    return {
        "total_searches": total_searches or 0,
        "total_matches": total_matches or 0,
        "total_wanted_profiles": total_profiles or 0,
        "verified_matches": verified_count or 0,
        "searches_today": searches_today or 0,
        "matches_today": matches_today or 0,
    }
