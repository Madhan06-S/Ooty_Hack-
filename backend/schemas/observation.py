from typing import Optional, List
from pydantic import BaseModel, Field

class UnifiedObservation(BaseModel):
    observation_id: str
    source_id: str = "UNKNOWN"
    audio_path: Optional[str] = None
    image_path: Optional[str] = None
    timestamp: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    habitat: str = "UNKNOWN"
    elevation_m: Optional[float] = None
    temp_c: Optional[float] = None
    species_label: str = "UNKNOWN"
    audio_quality: Optional[float] = Field(default=None, ge=0.0, le=1.0)
    image_quality: Optional[float] = Field(default=None, ge=0.0, le=1.0)
    modality_availability: List[str] = []
    source_provenance: str = "local"

class SystemHealth(BaseModel):
    status: str
    device: str
    models_cached: dict
    pipeline_modules: List[str]
