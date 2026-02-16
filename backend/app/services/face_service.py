"""Face detection, embedding extraction, and matching using DeepFace."""
import hashlib
from typing import List, Tuple, Optional

import numpy as np
from deepface import DeepFace
from app.config import get_settings

settings = get_settings()


def _embedding_to_bytes(embedding: np.ndarray) -> bytes:
    return embedding.astype(np.float32).tobytes()


def _bytes_to_embedding(data: bytes) -> np.ndarray:
    n = len(data) // 4  # float32 = 4 bytes
    return np.frombuffer(data, dtype=np.float32, count=n)


def _l2_distance(a: np.ndarray, b: np.ndarray) -> float:
    return float(np.linalg.norm(a - b))


def distance_to_confidence(distance: float) -> float:
    """Convert L2 distance to 0-100 confidence. Lower distance = higher confidence."""
    # Normalize distance to confidence score
    # Lower distance = higher confidence
    # Using a sigmoid-like curve to handle varying distances gracefully
    if distance <= 0:
        return 100.0
    if distance >= 10:  # Very high distance = very low confidence
        return 0.0
    # Map distance to confidence using exponential falloff
    # distance 0 = 100%, distance 1.0 = 89%, distance 2 = 79%, distance 5 = 43%, distance 10 = 0%
    confidence = max(0, 100 * (1.0 - (distance / 10.0)))
    return confidence


def image_hash_from_bytes(image_bytes: bytes) -> str:
    return hashlib.sha256(image_bytes).hexdigest()[:64]


class FaceService:
    """Service for face detection, embedding extraction, and matching."""

    def __init__(self):
        self.model_name = settings.face_model_name

    def extract_embedding_from_image(self, image_bytes: bytes) -> Tuple[Optional[np.ndarray], Optional[str]]:
        """
        Detect face and extract embedding from image bytes.
        Returns (embedding, error_message). If no face or error, embedding is None.
        """
        try:
            import cv2
            nparr = np.frombuffer(image_bytes, np.uint8)
            img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
            if img is None:
                return None, "Invalid image data"
            
            print(f"DEBUG: Image shape: {img.shape}, dtype: {img.dtype}")
            
            # Use RetinaFace - more robust and consistent
            representations = DeepFace.represent(
                img,
                model_name=self.model_name,
                enforce_detection=True,
                detector_backend="retinaface",
                align=True,
            )
            if not representations:
                return None, "No face detected in image"
            
            # Get the embedding with highest confidence (largest embedding)
            embedding = np.array(representations[0]["embedding"], dtype=np.float32)
            print(f"DEBUG: Embedding extracted - shape: {embedding.shape}, first 5 values: {embedding[:5]}")
            return embedding, None
        except Exception as e:
            msg = str(e)
            print(f"DEBUG: Face extraction error: {msg}")
            if "Face could not be detected" in msg or "detected" in msg.lower():
                return None, "No face detected in image"
            return None, msg

    def embedding_to_bytes(self, embedding: np.ndarray) -> bytes:
        return _embedding_to_bytes(embedding)

    async def add_embedding_to_profile(self, profile_id: int, image_bytes: bytes, db) -> Tuple[bool, Optional[str]]:
        """Extract embedding from image and store for profile. Returns (success, error)."""
        embedding, err = self.extract_embedding_from_image(image_bytes)
        if err:
            return False, err
        from app.models.wanted import FaceEmbedding
        img_hash = image_hash_from_bytes(image_bytes)
        data = self.embedding_to_bytes(embedding)
        rec = FaceEmbedding(profile_id=profile_id, embedding_data=data, image_hash=img_hash)
        db.add(rec)
        await db.flush()
        return True, None

    async def find_best_match(
        self,
        query_embedding: np.ndarray,
        db,
    ) -> List[Tuple[int, float, float]]:
        """Compare query embedding to DB; returns (profile_id, distance, confidence) sorted by distance."""
        from app.models.wanted import FaceEmbedding, WantedProfile
        from sqlalchemy import select

        result = await db.execute(
            select(FaceEmbedding).join(WantedProfile).where(WantedProfile.is_active == True)
        )
        rows = result.scalars().all()
        candidates = []
        for row in rows:
            stored = _bytes_to_embedding(row.embedding_data)
            dist = _l2_distance(query_embedding, stored)
            conf = distance_to_confidence(dist)
            candidates.append((row.profile_id, dist, conf))
        candidates.sort(key=lambda x: x[1])
        return candidates
