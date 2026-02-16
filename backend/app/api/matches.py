"""Match history and manual verification."""
from typing import Annotated, List, Optional
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, desc

from app.database import get_db
from app.models.user import User, Role
from app.models.match import MatchRecord
from app.models.wanted import WantedProfile
from app.schemas.match import MatchRecordResponse, MatchVerifyRequest
from app.core.deps import get_current_user, require_roles
from app.core.audit import log_audit
from datetime import datetime

router = APIRouter()


@router.get("", response_model=List[MatchRecordResponse])
async def list_matches(
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
    skip: int = 0,
    limit: int = 50,
    user_id: Optional[int] = Query(None),
    matched_only: bool = False,
):
    q = select(MatchRecord)
    if current_user.role != Role.ADMIN and current_user.role != Role.OFFICER:
        q = q.where(MatchRecord.user_id == current_user.id)
    elif user_id is not None:
        q = q.where(MatchRecord.user_id == user_id)
    if matched_only:
        q = q.where(MatchRecord.matched == True)
    q = q.order_by(desc(MatchRecord.created_at)).offset(skip).limit(limit)
    result = await db.execute(q)
    rows = result.scalars().all()
    return [MatchRecordResponse.model_validate(r) for r in rows]


@router.get("/{match_id}", response_model=MatchRecordResponse)
async def get_match(
    match_id: int,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
):
    result = await db.execute(select(MatchRecord).where(MatchRecord.id == match_id))
    rec = result.scalar_one_or_none()
    if not rec:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Match not found")
    if current_user.role not in (Role.ADMIN, Role.OFFICER) and rec.user_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized")
    return MatchRecordResponse.model_validate(rec)


@router.patch("/{match_id}/verify", response_model=MatchRecordResponse)
async def verify_match(
    match_id: int,
    data: MatchVerifyRequest,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User, Depends(require_roles([Role.ADMIN, Role.OFFICER]))],
):
    result = await db.execute(select(MatchRecord).where(MatchRecord.id == match_id))
    rec = result.scalar_one_or_none()
    if not rec:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Match not found")
    rec.verified = data.verified
    rec.verified_by_id = current_user.id
    rec.verified_at = datetime.utcnow()
    rec.notes = data.notes
    await db.flush()
    await log_audit(
        db,
        action="match_verify",
        user_id=current_user.id,
        resource="match_record",
        resource_id=match_id,
        details=f"verified={data.verified}",
    )
    return MatchRecordResponse.model_validate(rec)
