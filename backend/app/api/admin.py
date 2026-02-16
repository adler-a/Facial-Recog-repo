"""Admin: user and record management."""
from typing import Annotated, List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.database import get_db
from app.models.user import User, Role
from app.schemas.auth import UserCreate, UserResponse
from app.core.deps import get_current_user, require_roles
from app.core.security import get_password_hash
from app.core.audit import log_audit
from pydantic import BaseModel

router = APIRouter()


class UserActiveUpdate(BaseModel):
    active: bool = True


@router.get("/users", response_model=List[UserResponse])
async def list_users(
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User, Depends(require_roles([Role.ADMIN]))],
):
    result = await db.execute(select(User).order_by(User.created_at.desc()))
    users = result.scalars().all()
    return [UserResponse.model_validate(u) for u in users]


@router.post("/users", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
async def create_user(
    data: UserCreate,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User, Depends(require_roles([Role.ADMIN]))],
):
    result = await db.execute(select(User).where(User.email == data.email))
    if result.scalar_one_or_none():
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Email already registered")
    user = User(
        email=data.email,
        hashed_password=get_password_hash(data.password),
        full_name=data.full_name,
        role=data.role,
    )
    db.add(user)
    await db.flush()
    await log_audit(db, action="admin_user_create", user_id=current_user.id, resource="user", resource_id=user.id)
    return UserResponse.model_validate(user)


@router.patch("/users/{user_id}/active")
async def set_user_active(
    user_id: int,
    body: UserActiveUpdate,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User, Depends(require_roles([Role.ADMIN]))],
):
    if user_id == current_user.id:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Cannot deactivate yourself")
    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    active = body.active
    user.is_active = active
    await db.flush()
    await log_audit(db, action="admin_user_toggle", user_id=current_user.id, resource="user", resource_id=user_id, details=f"active={active}")
    return {"status": "ok", "is_active": active}
