from pathlib import Path
import json
from backend.schemas.observation import UnifiedObservation
from backend.core.database import init_db

def test_schema_validation():
    obs = UnifiedObservation(observation_id="OBS_TEST_01", habitat="Evergreen forest", audio_quality=0.92)
    assert obs.observation_id == "OBS_TEST_01"
    assert obs.species_label == "UNKNOWN"

def test_sqlite_init():
    db_path = init_db()
    assert Path(db_path).exists()

def test_configs_exist():
    for cfg in ["configs/audio.yaml", "configs/vision.yaml", "configs/fusion.yaml"]:
        assert Path(cfg).exists()

def test_outputs_exist():
    report = Path("outputs/evaluation_report.json")
    assert report.exists()
    data = json.loads(report.read_text())
    assert "known_species_metrics" in data
