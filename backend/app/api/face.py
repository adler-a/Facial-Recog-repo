"""Face processing: capture/upload image, detect, match, return result."""
from typing import Annotated
from fastapi import APIRouter, Depends, HTTPException, status, Request, UploadFile, File
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.database import get_db
from app.models.user import User
from app.models.wanted import WantedProfile
from app.models.match import MatchRecord
from app.schemas.match import MatchResult, MatchResultProfile
from app.core.deps import get_current_user, require_roles
from app.core.audit import log_audit
from app.services.face_service import FaceService, distance_to_confidence, image_hash_from_bytes
from app.config import get_settings

router = APIRouter()
settings = get_settings()
face_service = FaceService()


@router.post("/process", response_model=MatchResult)
async def process_face(
    request: Request,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
    file: UploadFile = File(...),
):
    """Accept image (capture or upload), detect face, match against wanted DB, log and return result."""
    content = await file.read()
    if len(content) > 10 * 1024 * 1024:  # 10 MB
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Image too large")
    embedding, err = face_service.extract_embedding_from_image(content)
    if err:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=err)
    candidates = await face_service.find_best_match(embedding, db)
    img_hash = image_hash_from_bytes(content)
    best = candidates[0] if candidates else None
    if not best:
        # No profiles in DB
        record = MatchRecord(
            user_id=current_user.id,
            profile_id=None,
            confidence=0.0,
            distance=0.0,
            matched=False,
            image_hash=img_hash,
        )
        db.add(record)
        await db.flush()
        await log_audit(
            db,
            action="face_search",
            user_id=current_user.id,
            details="No match; no profiles in database",
            ip_address=request.client.host if request.client else None,
        )
        return MatchResult(matched=False, confidence=0.0, distance=0.0, match_record_id=record.id)
    profile_id, distance, confidence = best
    matched = distance <= settings.match_threshold
    record = MatchRecord(
        user_id=current_user.id,
        profile_id=profile_id,
        confidence=confidence,
        distance=distance,
        matched=matched,
        image_hash=img_hash,
    )
    db.add(record)
    await db.flush()
    profile_result = None
    if profile_id:
        res = await db.execute(select(WantedProfile).where(WantedProfile.id == profile_id))
        prof = res.scalar_one_or_none()
        if prof:
            profile_result = MatchResultProfile(
                id=prof.id,
                full_name=prof.full_name,
                aliases=prof.aliases,
                nationality=prof.nationality,
                alert_level=prof.alert_level,
                charges=prof.charges,
            )
    await log_audit(
        db,
        action="face_search",
        user_id=current_user.id,
        resource="match",
        resource_id=record.id,
        details=f"matched={matched} profile_id={profile_id} confidence={confidence:.2f}",
        ip_address=request.client.host if request.client else None,
    )
    return MatchResult(
        matched=matched,
        confidence=confidence,
        distance=distance,
        profile=profile_result,
        match_record_id=record.id,
    )
