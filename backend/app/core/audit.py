"""Audit logging for accountability."""
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import insert
from app.models.audit import AuditLog


async def log_audit(
    db: AsyncSession,
    action: str,
    user_id: int | None = None,
    resource: str | None = None,
    resource_id: int | None = None,
    details: str | None = None,
    ip_address: str | None = None,
    user_agent: str | None = None,
) -> None:
    await db.execute(
        insert(AuditLog).values(
            user_id=user_id,
            action=action,
            resource=resource,
            resource_id=resource_id,
            details=details,
            ip_address=ip_address,
            user_agent=user_agent,
        )
    )
    await db.flush()
