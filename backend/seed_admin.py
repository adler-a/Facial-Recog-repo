"""Create initial admin user. Run: python -m asyncio seed_admin.py (or use script below)."""
import asyncio
from sqlalchemy import select
from app.database import AsyncSessionLocal, init_db
from app.models.user import User, Role
from app.core.security import get_password_hash


async def seed():
    await init_db()
    async with AsyncSessionLocal() as db:
        r = await db.execute(select(User).where(User.email == "admin@system.local"))
        if r.scalar_one_or_none():
            print("Admin user already exists.")
            return
        user = User(
            email="admin@system.local",
            hashed_password=get_password_hash("AdminChangeMe123!"),
            full_name="System Administrator",
            role=Role.ADMIN,
        )
        db.add(user)
        await db.commit()
        print("Admin user created: admin@system.local / AdminChangeMe123!")
        print("Change the password after first login.")


if __name__ == "__main__":
    asyncio.run(seed())
