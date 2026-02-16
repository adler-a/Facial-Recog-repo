"""Audit log API (admin only)."""
from typing import Annotated, List, Optional
from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, desc

from app.database import get_db
from app.models.user import User, Role
from app.models.audit import AuditLog
from app.schemas.audit import AuditLogResponse
from app.core.deps import get_current_user, require_roles

router = APIRouter()


@router.get("", response_model=List[AuditLogResponse])
async def list_audit_logs(
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User, Depends(require_roles([Role.ADMIN]))],
    skip: int = 0,
    limit: int = 100,
    action: Optional[str] = Query(None),
    user_id: Optional[int] = Query(None),
):
    q = select(AuditLog)
    if action:
        q = q.where(AuditLog.action == action)
    if user_id is not None:
        q = q.where(AuditLog.user_id == user_id)
    q = q.order_by(desc(AuditLog.created_at)).offset(skip).limit(limit)
    result = await db.execute(q)
    rows = result.scalars().all()
    return [AuditLogResponse.model_validate(r) for r in rows]
