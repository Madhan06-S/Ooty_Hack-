from pathlib import Path

from fastapi.testclient import TestClient

from api.index import app

client = TestClient(app)
raw = Path("data/01_raw")


def test_reports():
    assert client.get("/health").json()["status"] == "ok"
    benchmark = client.get("/api/benchmark").json()
    assert len(benchmark["offline_benchmark"]["leaderboard"]) == 10
    assert benchmark["evaluation"]["accuracy"] > .9158
    assert benchmark["nested_validation"]["accuracy"] > .91
    assert client.get("/priority-queue").json()
    assert client.get("/report").json()["known_species_metrics"]


def test_upload():
    files = [("files", (f.name, f.read_bytes())) for f in raw.glob("*.csv")]
    assert client.post("/api/datasets/solve", files=files[:1]).status_code == 400
    for labelled in (True, False):
        selected = [f for f in files if labelled or f[1][0] != "reference_occupancy.csv"]
        response = client.post("/api/datasets/solve", files=selected, data={"budget_limit": 15})
        assert response.status_code == 200, response.text
        result = response.json()
        assert result["summary"]["audit"]["budgetUsed"] <= 15
        assert result["validationReport"]["hasReferenceLabels"] is labelled
        assert result["summary"]["validation"]["auroc"] > .9727
        assert not result["folderPath"]
    assert not client.get("/api/datasets").json()["datasets"]


def test_media():
    for name, kind in [("audio/OBS_0001.wav", "audio"), ("images/OBS_0001.jpg", "image")]:
        path = raw / name
        result = client.post("/api/datasets/media-analyze", files={"file": (path.name, path.read_bytes())})
        assert result.json()["kind"] == kind
        assert 0 <= result.json()[kind + "_quality"] <= 1
