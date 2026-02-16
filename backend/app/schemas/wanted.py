from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, Field


class WantedProfileCreate(BaseModel):
    full_name: str = Field(..., min_length=1, max_length=255)
    aliases: Optional[List[str]] = None
    date_of_birth: Optional[str] = None
    nationality: Optional[str] = None
    description: Optional[str] = None
    charges: Optional[str] = None
    alert_level: str = Field(default="medium", pattern="^(low|medium|high|critical)$")


class WantedProfileUpdate(BaseModel):
    full_name: Optional[str] = Field(None, min_length=1, max_length=255)
    aliases: Optional[List[str]] = None
    date_of_birth: Optional[str] = None
    nationality: Optional[str] = None
    description: Optional[str] = None
    charges: Optional[str] = None
    alert_level: Optional[str] = Field(None, pattern="^(low|medium|high|critical)$")
    is_active: Optional[bool] = None


class FaceEmbeddingResponse(BaseModel):
    id: int
    profile_id: int
    created_at: datetime

    class Config:
        from_attributes = True


class WantedProfileResponse(BaseModel):
    id: int
    full_name: str
    aliases: Optional[str] = None
    date_of_birth: Optional[str] = None
    nationality: Optional[str] = None
    description: Optional[str] = None
    charges: Optional[str] = None
    alert_level: str
    is_active: bool
    created_at: datetime
    embedding_count: Optional[int] = 0

    class Config:
        from_attributes = True
