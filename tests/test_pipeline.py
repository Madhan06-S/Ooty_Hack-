import csv
import json
from pathlib import Path

from backend.core.database import init_db
from backend.schemas.observation import UnifiedObservation


def test_schema_validation():
    obs = UnifiedObservation(
        observation_id="OBS_TEST_01",
        habitat="Evergreen forest",
        audio_quality=0.92,
    )
    assert obs.observation_id == "OBS_TEST_01"
    assert obs.species_label == "UNKNOWN"


def test_sqlite_init(tmp_path, monkeypatch):
    monkeypatch.chdir(tmp_path)
    db_path = init_db()
    assert Path(db_path).exists()


def test_configs_exist():
    for cfg in ["research/configs/audio.yaml", "research/configs/vision.yaml", "research/configs/fusion.yaml"]:
        assert Path(cfg).exists()


def test_outputs_exist():
    report = Path("outputs/research/media/evaluation_report.json")
    assert report.exists()
    data = json.loads(report.read_text())
    assert "known_species_metrics" in data


def test_mission02_baseline_and_constraints():
    summary_path = Path("outputs/research/baseline/ghost_population_summary.json")
    plan_path = Path("outputs/research/baseline/audit_site_plan.csv")
    assert summary_path.exists()
    assert plan_path.exists()

    summary = json.loads(summary_path.read_text())
    assert summary["cal_cv_auroc"] >= 0.91
    assert summary["cal_cv_brier"] <= 0.12
    assert summary["cal_cv_macro_f1"] >= 0.84
    assert summary["audit_cost_used"] <= summary["audit_budget_limit"] <= 30
    assert summary["audit_sites_selected"] == 26
    for region, count in summary["audit_regions_count"].items():
        assert count >= 2, f"Region {region} failed >=2 constraint"

    with plan_path.open() as f:
        rows = list(csv.DictReader(f))
    selected = [r for r in rows if str(r.get("selected_for_audit", "")).lower() == "true"]
    assert len(selected) == 26
    assert selected[0]["site_id"] == "SITE-074"


def test_multimodel_occupancy_benchmark():
    bench_path = Path("outputs/research/occupancy_benchmark.json")
    assert bench_path.exists()
    bench = json.loads(bench_path.read_text())
    assert bench["feature_count"] == 97
    assert len(bench["leaderboard"]) == 10
    ev = bench["evaluation"]
    assert ev["auroc"] >= 0.96
    assert ev["macro_f1"] >= 0.90
    assert ev["brier"] <= 0.08
    assert ev["ece"] <= 0.015


def test_real_camera_trap_clusters():
    clusters_path = Path("outputs/research/camera/hf_real_clusters_summary.json")
    assert clusters_path.exists()
    data = json.loads(clusters_path.read_text())
    assert data["total_real_images"] == 200
    assert data["n_clusters_found"] == 3
    assert data["outliers_noise"] == 0
    assert data["silhouette_score"] >= 0.80
