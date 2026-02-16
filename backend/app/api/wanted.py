"""CRUD for wanted profiles and face embeddings."""
from typing import Annotated, List, Optional
from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func

from app.database import get_db
from app.models.user import User, Role
from app.models.wanted import WantedProfile, FaceEmbedding
from app.schemas.wanted import WantedProfileCreate, WantedProfileUpdate, WantedProfileResponse
from app.core.deps import get_current_user, require_roles
from app.core.audit import log_audit
from app.services.face_service import FaceService

router = APIRouter()
face_service = FaceService()


def _profile_to_response(p: WantedProfile, embedding_count: Optional[int] = None) -> WantedProfileResponse:
    if embedding_count is None:
        embedding_count = len(p.embeddings) if p.embeddings else 0
    return WantedProfileResponse(
        id=p.id,
        full_name=p.full_name,
        aliases=p.aliases,
        date_of_birth=p.date_of_birth,
        nationality=p.nationality,
        description=p.description,
        charges=p.charges,
        alert_level=p.alert_level,
        is_active=p.is_active,
        created_at=p.created_at,
        embedding_count=embedding_count,
    )


@router.get("", response_model=List[WantedProfileResponse])
async def list_profiles(
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
    skip: int = 0,
    limit: int = 50,
    active_only: bool = True,
):
    q = select(WantedProfile)
    if active_only:
        q = q.where(WantedProfile.is_active == True)
    q = q.offset(skip).limit(limit).order_by(WantedProfile.created_at.desc())
    result = await db.execute(q)
    profiles = result.scalars().all()
    counts = await db.execute(
        select(FaceEmbedding.profile_id, func.count(FaceEmbedding.id)).group_by(FaceEmbedding.profile_id)
    )
    count_map = {pid: c for pid, c in counts.all()}
    return [_profile_to_response(p, count_map.get(p.id, 0)) for p in profiles]


@router.get("/{profile_id}", response_model=WantedProfileResponse)
async def get_profile(
    profile_id: int,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
):
    result = await db.execute(select(WantedProfile).where(WantedProfile.id == profile_id))
    profile = result.scalar_one_or_none()
    if not profile:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Profile not found")
    return _profile_to_response(profile)


@router.post("", response_model=WantedProfileResponse, status_code=status.HTTP_201_CREATED)
async def create_profile(
    data: WantedProfileCreate,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User, Depends(require_roles([Role.ADMIN, Role.OFFICER]))],
):
    import json
    profile = WantedProfile(
        full_name=data.full_name,
        aliases=json.dumps(data.aliases) if data.aliases else None,
        date_of_birth=data.date_of_birth,
        nationality=data.nationality,
        description=data.description,
        charges=data.charges,
        alert_level=data.alert_level,
        created_by_id=current_user.id,
    )
    db.add(profile)
    await db.flush()
    await log_audit(db, action="profile_create", user_id=current_user.id, resource="wanted_profile", resource_id=profile.id)
    return _profile_to_response(profile, 0)


@router.patch("/{profile_id}", response_model=WantedProfileResponse)
async def update_profile(
    profile_id: int,
    data: WantedProfileUpdate,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User, Depends(require_roles([Role.ADMIN, Role.OFFICER]))],
):
    import json
    result = await db.execute(select(WantedProfile).where(WantedProfile.id == profile_id))
    profile = result.scalar_one_or_none()
    if not profile:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Profile not found")
    if data.full_name is not None:
        profile.full_name = data.full_name
    if data.aliases is not None:
        profile.aliases = json.dumps(data.aliases)
    if data.date_of_birth is not None:
        profile.date_of_birth = data.date_of_birth
    if data.nationality is not None:
        profile.nationality = data.nationality
    if data.description is not None:
        profile.description = data.description
    if data.charges is not None:
        profile.charges = data.charges
    if data.alert_level is not None:
        profile.alert_level = data.alert_level
    if data.is_active is not None:
        profile.is_active = data.is_active
    await db.flush()
    await log_audit(db, action="profile_update", user_id=current_user.id, resource="wanted_profile", resource_id=profile_id)
    return _profile_to_response(profile)


@router.delete("/{profile_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_profile(
    profile_id: int,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User, Depends(require_roles([Role.ADMIN]))],
):
    result = await db.execute(select(WantedProfile).where(WantedProfile.id == profile_id))
    profile = result.scalar_one_or_none()
    if not profile:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Profile not found")
    await db.delete(profile)
    await log_audit(db, action="profile_delete", user_id=current_user.id, resource="wanted_profile", resource_id=profile_id)


@router.post("/{profile_id}/embeddings")
async def add_face_embedding(
    profile_id: int,
    file: UploadFile = File(...),
    db: Annotated[AsyncSession, Depends(get_db)] = ...,
    current_user: Annotated[User, Depends(require_roles([Role.ADMIN, Role.OFFICER]))] = ...,
):
    result = await db.execute(select(WantedProfile).where(WantedProfile.id == profile_id))
    profile = result.scalar_one_or_none()
    if not profile:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Profile not found")
    content = await file.read()
    if len(content) > 10 * 1024 * 1024:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Image too large")
    success, err = await face_service.add_embedding_to_profile(profile_id, content, db)
    if not success:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=err or "Failed to add embedding")
    await log_audit(db, action="embedding_add", user_id=current_user.id, resource="wanted_profile", resource_id=profile_id)
    return {"status": "ok", "message": "Face embedding added"}


@router.delete("/{profile_id}/embeddings", status_code=status.HTTP_204_NO_CONTENT)
async def delete_all_embeddings(
    profile_id: int,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User, Depends(require_roles([Role.ADMIN, Role.OFFICER]))],
):
    result = await db.execute(select(WantedProfile).where(WantedProfile.id == profile_id))
    profile = result.scalar_one_or_none()
    if not profile:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Profile not found")
    await db.execute(FaceEmbedding.__table__.delete().where(FaceEmbedding.profile_id == profile_id))
    await log_audit(db, action="embeddings_delete", user_id=current_user.id, resource="wanted_profile", resource_id=profile_id)
