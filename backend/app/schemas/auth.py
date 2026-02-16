from datetime import datetime
from typing import Optional
from pydantic import BaseModel
from app.models.user import Role


class UserCreate(BaseModel):
    email: str
    password: str
    full_name: str
    role: Role = Role.VIEWER


class UserLogin(BaseModel):
    email: str
    password: str


class UserResponse(BaseModel):
    id: int
    email: str
    full_name: str
    role: Role
    is_active: bool
    created_at: datetime

    class Config:
        from_attributes = True


class TokenPayload(BaseModel):
    sub: int
    email: str
    role: str
    exp: datetime
    type: str = "access"


class Token(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    expires_in: int
    user: UserResponse
