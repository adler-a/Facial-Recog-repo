from datetime import datetime
from typing import Optional
from pydantic import BaseModel


class MatchRecordResponse(BaseModel):
    id: int
    user_id: int
    profile_id: Optional[int] = None
    confidence: float
    distance: float
    matched: bool
    verified: Optional[bool] = None
    verified_at: Optional[datetime] = None
    notes: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True


class MatchVerifyRequest(BaseModel):
    verified: bool
    notes: Optional[str] = None


class MatchResultProfile(BaseModel):
    id: int
    full_name: str
    aliases: Optional[str] = None
    nationality: Optional[str] = None
    alert_level: str
    charges: Optional[str] = None


class MatchResult(BaseModel):
    matched: bool
    confidence: float
    distance: float
    profile: Optional[MatchResultProfile] = None
    match_record_id: Optional[int] = None
