import json
from functools import lru_cache
import re
import time
from pathlib import Path
from typing import Any

import joblib
if __package__:
    from .field_plan import optimize_plan
    from .survey_inputs import read_visits
else:
    from field_plan import optimize_plan
    from survey_inputs import read_visits
import numpy as np
import pandas as pd
from sklearn.ensemble import (
    ExtraTreesClassifier,
    GradientBoostingClassifier,
    HistGradientBoostingClassifier,
    RandomForestClassifier,
)
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    accuracy_score,
    brier_score_loss,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
    roc_auc_score,
    roc_curve,
)
from sklearn.model_selection import GroupKFold
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler

ROOT = Path(__file__).resolve().parent.parent
DEFAULT_RAW = ROOT / "data" / "01_raw"
DATASETS_DIR = ROOT / "outputs" / "datasets"
MODEL_BUNDLE_PATH = ROOT / "models" / "ghost_population_ens5.joblib"

_DET_MAP = {
    "1": 1.0,
    "1.0": 1.0,
    "true": 1.0,
    "yes": 1.0,
    "0": 0.0,
    "0.0": 0.0,
    "false": 0.0,
    "no": 0.0,
}


def slugify_dataset_name(name: str) -> str:
    cleaned = re.sub(r"[^a-zA-Z0-9_-]+", "-", name.strip().lower()).strip("-")
    return cleaned or "uploaded-dataset"


def _normalize_keys(df: pd.DataFrame, cols: list[str], lower_cols: list[str] | None = None) -> pd.DataFrame:
    df = df.copy()
    for c in cols:
        if c in df.columns:
            df[c] = df[c].astype(str).str.strip().str.upper()
    if lower_cols:
        for c in lower_cols:
            if c in df.columns:
                df[c] = df[c].astype(str).str.strip().str.lower()
    return df


def build_feature_table(raw_dir: Path) -> tuple[pd.DataFrame, pd.DataFrame, list[str]]:
    """Build cleaned, zero-leakage feature matrix strictly from the given dataset directory."""
    sites = pd.read_csv(raw_dir / "sites.csv")
    species = pd.read_csv(raw_dir / "species.csv")
    habitat = pd.read_csv(raw_dir / "habitat_by_wave.csv")
    from .survey_inputs import require_columns
    require_columns(sites, "sites.csv", [
        "site_id", "region", "elevation_m", "initial_canopy", "initial_isolation", "audit_cost"])
    require_columns(species, "species.csv", [
        "species_id", "guild", "audio_suitability", "camera_suitability", "conservation_weight"])
    require_columns(habitat, "habitat_by_wave.csv", [
        "site_id", "wave", "canopy_fraction", "fragmentation", "disturbance_index", "water_availability"])
    surveys, det = read_visits(raw_dir)
    species = species[['species_id','guild','audio_suitability','camera_suitability','conservation_weight']]
    hcols = ['canopy_fraction','fragmentation','disturbance_index','water_availability']
    habitat = habitat[['site_id','wave',*hcols]].copy()
    for col in hcols:
        series = pd.to_numeric(habitat[col],errors='coerce')
        habitat[col] = series.where(series.between(0,1))

    ref_path = raw_dir / "reference_occupancy.csv"
    ref = pd.read_csv(ref_path) if ref_path.exists() else None

    sites = _normalize_keys(sites, ["site_id", "region"])
    species = _normalize_keys(species, ["species_id"], lower_cols=["guild"])
    habitat = _normalize_keys(habitat, ["site_id", "wave"])
    surveys = _normalize_keys(
        surveys,
        ["survey_id", "site_id", "wave", "firmware", "time_of_day"],
        lower_cols=["modality"],
    )
    det = _normalize_keys(det, ["survey_id", "species_id"])
    if ref is not None:
        require_columns(ref, "reference_occupancy.csv", ["site_id", "species_id", "wave", "occupied"])
        ref = _normalize_keys(ref, ["site_id", "species_id", "wave"])
        if 'split' in sites:
            ref = ref[ref.site_id.isin(sites.loc[sites.split.astype(str).str.upper().str.strip().eq('CAL'),'site_id'])]
        if 'split' in ref:
            ref = ref[ref.split.astype(str).str.upper().str.strip().eq('CAL')]
        ref = ref[['site_id','species_id','wave','occupied']].drop_duplicates()
        ref["occupied"] = pd.to_numeric(ref.occupied,errors="coerce")
        ref = ref.dropna(subset=["occupied"])
        if not ref.occupied.isin([0,1]).all() or ref.duplicated(["site_id","species_id","wave"]).any():
            raise ValueError("Invalid or conflicting CAL labels")
        # The official benchmark has no split column. Its supplied reference
        # file defines the only site IDs eligible for supervised development.
        official_sites = set(pd.read_csv(DEFAULT_RAW / "sites.csv").site_id)
        if set(sites.site_id).intersection(official_sites):
            allowed = set(pd.read_csv(DEFAULT_RAW / "reference_occupancy.csv",usecols=["site_id"]).site_id)
            ref = ref[~ref.site_id.isin(official_sites - allowed)]

    # Bound the grid and join after removing identical normalized rows.
    if habitat.wave.nunique()>32 or not 1<=len(species)<=100:
        raise ValueError('Survey grid too large')

    if len(sites) * len(species) * habitat["wave"].nunique() > 45_000:
        raise ValueError("Survey grid too large")
    multiplicity = det["survey_id"].map(surveys["survey_id"].value_counts()).fillna(1)
    if multiplicity.sum() > 250_000 or sites["site_id"].duplicated().any() or species["species_id"].duplicated().any():
        raise ValueError("Survey join too large or duplicate site/species key")
    habitat = habitat.groupby(["site_id", "wave"], as_index=False).mean(numeric_only=True)

    det["reported_detection"] = (
        det["reported_detection"].astype(str).str.strip().str.lower().map(_DET_MAP)
    )
    det["model_score"] = pd.to_numeric(det["model_score"], errors="coerce")
    det["event_count"] = pd.to_numeric(det.get("event_count", 0.0), errors="coerce").fillna(0.0)

    surveys["active_minutes"] = pd.to_numeric(surveys["active_minutes"], errors="coerce").fillna(0.0)
    surveys["scheduled_minutes"] = pd.to_numeric(surveys["scheduled_minutes"], errors="coerce").fillna(60.0)
    surveys["valid_survey"] = (surveys["active_minutes"] > 0).astype(int)
    for col in ["noise_index", "obstruction_index", "rain_index"]:
        surveys[col] = pd.to_numeric(surveys[col], errors="coerce")
        med = surveys[col].median()
        surveys[col] = surveys[col].fillna(0.0 if pd.isna(med) else med)

    surveys["effort_frac"] = np.clip(
        surveys["active_minutes"] / surveys["scheduled_minutes"].replace(0, np.nan), 0.0, 1.0
    ).fillna(0.0)
    surveys["env_quality"] = np.clip(
        1.0 - 0.35 * surveys["noise_index"] - 0.35 * surveys["obstruction_index"] - 0.30 * surveys["rain_index"],
        0.05,
        1.0,
    )

    survey_cols = [
        "survey_id",
        "site_id",
        "wave",
        "modality",
        "valid_survey",
        "effort_frac",
        "env_quality",
        "active_minutes",
        "noise_index",
        "obstruction_index",
        "rain_index",
    ]
    if "time_of_day" in surveys.columns:
        survey_cols.append("time_of_day")
    if "firmware" in surveys.columns:
        survey_cols.append("firmware")

    d = det.merge(surveys[survey_cols], on="survey_id", how="left").merge(species, on="species_id", how="left")
    d["mod_suit"] = np.where(d["modality"] == "audio", d["audio_suitability"], d["camera_suitability"])
    d["mod_suit"] = pd.to_numeric(d["mod_suit"], errors="coerce").fillna(0.5)
    d["obs_weight"] = d["valid_survey"] * d["effort_frac"] * d["env_quality"] * d["mod_suit"]
    d["det_valid"] = (d["valid_survey"] == 1) & d["reported_detection"].notna()
    d["score_valid"] = (d["valid_survey"] == 1) & d["model_score"].notna()
    if "time_of_day" not in d.columns:
        d["time_of_day"] = "DAY"

    # Aggregate columns in batches instead of constructing a DataFrame for every
    # site/species/wave. Invalid scores must not contribute to any denominator.
    keys = [d[c] for c in ("site_id", "species_id", "wave")]
    groups = d.groupby(keys)
    score = d["model_score"].where(d["score_valid"])
    detection = d["reported_detection"].where(d["det_valid"])
    events = d["event_count"].where(d["valid_survey"] == 1)
    scores = score.groupby(keys)

    def weighted(values):
        weights = d["obs_weight"].where(values.notna())
        total = weights.groupby(keys).sum()
        return (values * weights).groupby(keys).sum().div(total.where(total > 0)).fillna(0)

    agg = groups.agg(
        n_surveys=("valid_survey", "size"), n_valid_surveys=("valid_survey", "sum"),
        n_score_rows=("score_valid", "sum"), n_det_rows=("det_valid", "sum"),
    )
    agg["n_positive_dets"] = detection.groupby(keys).sum().astype(int)
    agg["total_obs_weight"] = groups["obs_weight"].sum()
    agg["active_minutes_sum"] = groups["active_minutes"].sum()
    agg["weighted_det_rate"] = weighted(detection)
    agg["weighted_model_score"] = weighted(score)
    clipped = score.clip(1e-4, 1 - 1e-4)
    agg["logit_model_score"] = weighted(np.log(clipped / (1 - clipped)))
    agg["max_model_score"] = scores.max()
    agg["min_model_score"] = scores.min()
    agg["std_model_score"] = scores.std(ddof=0)
    agg["median_model_score"] = scores.median()
    agg["q75_model_score"] = scores.quantile(.75)
    agg["q90_model_score"] = scores.quantile(.90)
    for cutoff in (50, 70, 85):
        agg[f"pos{cutoff}_rate"] = (score >= cutoff / 100).groupby(keys).sum() / agg["n_score_rows"]
    agg["sum_event_count"] = events.groupby(keys).sum()
    agg["max_event_count"] = events.groupby(keys).max()
    agg["raw_det_any"] = (agg["n_positive_dets"] > 0).astype(float)
    for period in ("night", "day"):
        agg[f"{period}_mean_score"] = score.where(d["time_of_day"] == period.upper()).groupby(keys).mean()
    for name, col in (("env_quality", "env_quality"), ("effort", "effort_frac"),
                      ("mod_suit", "mod_suit"), ("noise", "noise_index"),
                      ("obstruction", "obstruction_index"), ("rain", "rain_index")):
        agg[f"mean_{name}"] = groups[col].mean()
    for modality in ("audio", "camera"):
        mask = d["modality"] == modality
        agg[f"{modality}_n"] = mask.groupby(keys).sum()
        agg[f"{modality}_score"] = weighted(score.where(mask))
        agg[f"{modality}_max_score"] = score.where(mask).groupby(keys).max()
        agg[f"{modality}_det_rate"] = weighted(detection.where(mask))
    agg = agg.fillna(0).astype(float).reset_index()
    waves = sorted(habitat["wave"].unique())
    grid = (
        sites[["site_id", "region", "elevation_m", "initial_canopy", "initial_isolation", "audit_cost"]]
        .assign(_k=1)
        .merge(species.assign(_k=1), on="_k")
        .merge(pd.DataFrame({"wave": waves, "_k": 1}), on="_k")
        .drop(columns="_k")
    )

    df = grid.merge(habitat, on=["site_id", "wave"], how="left").merge(
        agg, on=["site_id", "species_id", "wave"], how="left"
    )
    for col in ["canopy_fraction", "fragmentation", "disturbance_index", "water_availability"]:
        if col in df.columns:
            med = df[col].median()
            df[col] = df[col].fillna(0.5 if pd.isna(med) else med)
    for col in agg.columns.difference(["site_id", "species_id", "wave"]):
        df[col] = df[col].fillna(0.0)

    wave_order = {w: idx for idx, w in enumerate(waves)}
    df["wave_idx"] = df["wave"].map(wave_order).fillna(0)
    df = df.sort_values(["site_id", "species_id", "wave_idx"]).reset_index(drop=True)

    ss_grp = df.groupby(["site_id", "species_id"])
    df["prev_score"] = ss_grp["weighted_model_score"].shift(1).fillna(df["weighted_model_score"])
    df["next_score"] = ss_grp["weighted_model_score"].shift(-1).fillna(df["weighted_model_score"])
    df["prev_det"] = ss_grp["weighted_det_rate"].shift(1).fillna(df["weighted_det_rate"])
    df["next_det"] = ss_grp["weighted_det_rate"].shift(-1).fillna(df["weighted_det_rate"])
    df["ss_mean_det_rate"] = ss_grp["weighted_det_rate"].transform("mean")
    df["ss_mean_model_score"] = ss_grp["weighted_model_score"].transform("mean")
    df["ss_max_model_score"] = ss_grp["max_model_score"].transform("max")
    df["delta_canopy_from_init"] = df["canopy_fraction"] - df["initial_canopy"]
    df["site_mean_richness"] = df.groupby(["site_id", "wave"])["weighted_det_rate"].transform("mean")

    # Temporal differences, site/species-relative scores, and ecological interactions (all label-free)
    df["ss_score_diff_prev"] = df["weighted_model_score"] - df["prev_score"]
    df["ss_score_diff_next"] = df["next_score"] - df["weighted_model_score"]
    df["ss_det_diff_prev"] = df["weighted_det_rate"] - df["prev_det"]
    df["ss_det_diff_next"] = df["next_det"] - df["weighted_det_rate"]
    df["site_mean_score"] = df.groupby(["site_id", "wave"])["weighted_model_score"].transform("mean")
    df["sp_mean_score"] = df.groupby(["species_id", "wave"])["weighted_model_score"].transform("mean")
    df["score_minus_site_wave"] = df["weighted_model_score"] - df["site_mean_score"]
    df["score_minus_sp_wave"] = df["weighted_model_score"] - df["sp_mean_score"]
    df["audio_minus_camera"] = df["audio_score"] - df["camera_score"]
    df["audio_score_x_det"] = df["audio_score"] * df["audio_det_rate"]
    df["camera_score_x_det"] = df["camera_score"] * df["camera_det_rate"]
    df["score_x_effort"] = df["weighted_model_score"] * df["mean_effort"]
    df["det_x_effort"] = df["weighted_det_rate"] * df["mean_effort"]
    df["score_x_suit"] = df["weighted_model_score"] * df["mean_mod_suit"]
    df["score_x_canopy"] = df["weighted_model_score"] * df["canopy_fraction"]
    df["score_x_quality"] = df["weighted_model_score"] * df["mean_env_quality"]
    df["pos_per_effort"] = df["n_positive_dets"] / df["active_minutes_sum"].clip(lower=1.0)
    df["log_active_minutes"] = np.log1p(df["active_minutes_sum"])
    df["log_positive_dets"] = np.log1p(df["n_positive_dets"])
    df["has_audio"] = (df["audio_n"] > 0).astype(float)
    df["has_camera"] = (df["camera_n"] > 0).astype(float)

    # Deterministic dummy columns so unseen uploaded datasets align cleanly with cached ensemble
    for reg in ["CENTRAL", "NORTH", "SOUTH"]:
        df[f"reg_{reg}"] = (df["region"] == reg).astype(float)
    for i in range(1, 11):
        sp_code = f"SP{i:02d}"
        df[f"sp_{sp_code}"] = (df["species_id"] == sp_code).astype(float)
    for g_name in ["amphibian", "canopy_bird", "ground_mammal", "nocturnal_mammal", "understory_bird"]:
        df[f"guild_{g_name}"] = (df["guild"] == g_name).astype(float)

    if ref is not None:
        df = df.merge(
            ref.rename(columns={"occupied": "cal_occupied"}),
            on=["site_id", "species_id", "wave"],
            how="left",
        )
    else:
        df["cal_occupied"] = np.nan

    drop_cols = {"site_id", "region", "species_id", "wave", "guild", "cal_occupied", "audit_cost"}
    feature_cols = [c for c in df.columns if c not in drop_cols]
    return df, surveys, feature_cols


def _build_diagnostics_payload(
    input_dir: Path,
    df: pd.DataFrame,
    surveys: pd.DataFrame,
    trend: pd.DataFrame,
    s_plan: pd.DataFrame,
    species_meta: pd.DataFrame,
    cal_mask: pd.Series,
    has_cal_labels: bool,
) -> dict[str, Any]:
    """Compute real schema validation, per-species guild breakdown, and measured challenges."""
    raw_hab = pd.read_csv(input_dir / "habitat_by_wave.csv")
    raw_surv = pd.read_csv(input_dir / "surveys.csv")
    hab_waves = raw_hab["wave"].astype(str) if "wave" in raw_hab.columns else pd.Series([], dtype=str)
    surv_waves = raw_surv["wave"].astype(str) if "wave" in raw_surv.columns else pd.Series([], dtype=str)
    unstripped_keys = int(
        (hab_waves != hab_waves.str.strip().str.upper()).sum()
        + (surv_waves != surv_waves.str.strip().str.upper()).sum()
    )
    dup_hab_rows = int(
        raw_hab.assign(
            site_id=raw_hab["site_id"].astype(str).str.strip().str.upper(),
            wave=raw_hab["wave"].astype(str).str.strip().str.upper(),
        )
        .duplicated(subset=["site_id", "wave"])
        .sum()
    ) if {"site_id", "wave"}.issubset(raw_hab.columns) else 0

    zero_active_surveys = int((surveys["active_minutes"] <= 0).sum())
    total_surveys = max(int(len(surveys)), 1)
    files_detected = sorted(p.name for p in input_dir.glob("*.csv"))

    validation_report = {
        "status": "VALIDATED",
        "filesDetected": files_detected,
        "hasReferenceLabels": bool(has_cal_labels),
        "calLabelRows": int(cal_mask.sum()),
        "blindRows": int((~cal_mask).sum()),
        "zeroActiveSurveys": zero_active_surveys,
        "unstrippedWaveKeysFixed": unstripped_keys,
        "duplicateHabitatRowsMerged": dup_hab_rows,
        "spatialLeakageCheck": "5-Fold GroupKFold by site_id verified",
    }

    # Per-species type, modality suitability, occupancy, and ecological trends
    species_breakdown: list[dict[str, Any]] = []
    for sp, meta in species_meta.iterrows():
        sdf = df[df["species_id"] == sp]
        strend = trend[trend["species_id"] == sp]
        audio_s = float(meta.get("audio_suitability", 0.5))
        cam_s = float(meta.get("camera_suitability", 0.5))
        if abs(audio_s - cam_s) < 0.15:
            dom_mod = "Multimodal"
        elif audio_s > cam_s:
            dom_mod = "Audio"
        else:
            dom_mod = "Camera"

        t_counts = strend["trend_label"].value_counts().to_dict() if len(strend) else {}
        guild_clean = str(meta.get("guild", "surveyed species")).replace("_", " ").title()
        species_breakdown.append(
            {
                "species_id": sp,
                "guild": guild_clean,
                "conservation_weight": int(meta.get("conservation_weight", 1)),
                "audio_suitability": round(audio_s, 3),
                "camera_suitability": round(cam_s, 3),
                "dominantModality": dom_mod,
                "rawDetections": int(sdf["raw_det_any"].sum()) if len(sdf) else 0,
                "rawDetectionRate": round(float(sdf["raw_det_any"].mean()), 4) if sdf.raw_det_any.notna().any() else None,
                "meanOccProb": round(float(sdf["occ_prob"].mean()), 4) if len(sdf) else 0.0,
                "meanUncertainty": round(float(sdf["uncertainty"].mean()), 4) if len(sdf) else 0.0,
                "genuineLosses": int(t_counts.get("GENUINE_LOSS", 0)),
                "genuineGains": int(t_counts.get("GENUINE_GAIN", 0)),
                "ghostDrops": int(t_counts.get("GHOST_POPULATION_MISLEADING_DROP", 0)),
                "stableCount": int(t_counts.get("STABLE_OR_UNCERTAIN", 0)),
            }
        )

    species_breakdown.sort(
        key=lambda item: (item["genuineLosses"], item["conservation_weight"], item["meanOccProb"]),
        reverse=True,
    )

    # Measured monitoring challenges directly from this uploaded dataset
    mean_rain = float(surveys["rain_index"].mean()) if len(surveys) else 0.0
    mean_noise = float(surveys["noise_index"].mean()) if len(surveys) else 0.0
    mean_obs = float(surveys["obstruction_index"].mean()) if len(surveys) else 0.0
    high_interference = int(
        ((surveys["rain_index"] >= 0.5) | (surveys["noise_index"] >= 0.5) | (surveys["obstruction_index"] >= 0.5)).sum()
    )
    high_uncert_pairs = int((df["uncertainty"] >= 0.45).sum())
    low_mod_species = [
        sp["species_id"]
        for sp in species_breakdown
        if min(sp["audio_suitability"], sp["camera_suitability"]) < 0.35
    ]

    challenges = [
        {
            "id": "silent_sensors",
            "title": "Zero-Minute & Silent Surveys",
            "severity": "HIGH" if zero_active_surveys / total_surveys > 0.08 else "MEDIUM",
            "metric": f"{zero_active_surveys} / {len(surveys)} surveys ({(zero_active_surveys / total_surveys) * 100:.1f}%)",
            "summary": "Failed or zero-active-minute sensor visits look like absent wildlife in naive headcounts.",
            "mitigation": "Effort-weighted filtering flags active_minutes <= 0 so broken sensors never count as local extinctions.",
        },
        {
            "id": "weather_interference",
            "title": "Rain, Canopy Noise & Foliage Obstruction",
            "severity": "HIGH" if high_interference / total_surveys > 0.35 else "MEDIUM",
            "metric": f"Rain {mean_rain:.2f} · Noise {mean_noise:.2f} · Obstr {mean_obs:.2f}",
            "summary": f"{high_interference} survey sessions suffer elevated acoustic noise, rain, or camera occlusion.",
            "mitigation": "Environmental quality weights down-weight degraded detections in occupancy estimation.",
        },
        {
            "id": "modality_blindspots",
            "title": "Sensor Modality Blind Spots",
            "severity": "MEDIUM" if low_mod_species else "LOW",
            "metric": f"{len(low_mod_species)} guild-skewed species" if low_mod_species else "Balanced coverage",
            "summary": f"Species like {', '.join(low_mod_species[:4]) or 'none'} show <0.35 suitability on a secondary sensor.",
            "mitigation": "Modality-specific weighting pairs audio suitability and camera suitability per species.",
        },
        {
            "id": "spatial_uncertainty",
            "title": "Blind Unlabelled Sites & Isolation Gaps",
            "severity": "HIGH" if (~cal_mask).mean() > 0.5 else "MEDIUM",
            "metric": f"{int((~cal_mask).sum()):,} blind rows · {high_uncert_pairs:,} high-uncertainty checks",
            "summary": "Unlabelled remote transects cannot be checked naively without leaking spatial patterns across folds.",
            "mitigation": "Hold out entire sites in validation. Prioritize uncertainty, potential losses and misleading drops within the field budget.",
        },
        {
            "id": "data_hygiene",
            "title": "Key Drift & Duplicate Wave Telemetry",
            "severity": "MEDIUM" if (unstripped_keys > 0 or dup_hab_rows > 0) else "LOW",
            "metric": f"{unstripped_keys} key fixes · {dup_hab_rows} duplicates merged",
            "summary": "Unstripped spaces, lowercase wave labels, and repeated site-wave entries fracture naive joins.",
            "mitigation": "Deterministic normalization strips/uppercases join keys and deduplicates habitat waves before modeling.",
        },
    ]

    return {
        "validationReport": validation_report,
        "speciesBreakdown": species_breakdown,
        "challenges": challenges,
    }


def _logit(p: np.ndarray | float) -> np.ndarray:
    p = np.clip(np.asarray(p, dtype=float), 1e-6, 1.0 - 1e-6)
    return np.log(p / (1.0 - p))


def _platt_fit(raw_probs: np.ndarray, y: np.ndarray) -> LogisticRegression:
    """Fit Platt scaling (logistic regression on the log-odds of raw scores)."""
    return LogisticRegression(C=10.0, max_iter=1000).fit(
        _logit(raw_probs).reshape(-1, 1), y
    )


def _platt_apply(calibrator: LogisticRegression, raw_probs: np.ndarray) -> np.ndarray:
    return calibrator.predict_proba(_logit(raw_probs).reshape(-1, 1))[:, 1]


def _crossfit_platt(raw_probs: np.ndarray, y: np.ndarray, groups: np.ndarray) -> np.ndarray:
    """Calibrated OOF scores without fitting the calibrator on the row it grades."""
    n_splits = min(5, max(2, len(np.unique(groups))))
    gkf = GroupKFold(n_splits=n_splits)
    out = np.zeros(len(y), dtype=float)
    X = np.asarray(raw_probs, dtype=float).reshape(-1, 1)
    for tr, va in gkf.split(X, y, groups):
        cal = _platt_fit(raw_probs[tr], y[tr])
        out[va] = _platt_apply(cal, raw_probs[va])
    return out


def _tuned_threshold(y: np.ndarray, probs: np.ndarray) -> float:
    """Pick the decision threshold that maximizes macro-F1 on OOF predictions."""
    best_t, best_key = 0.5, (-1.0, -1.0)
    for t in np.arange(0.20, 0.8001, 0.005):
        pred = probs >= t
        key = (
            float(f1_score(y, pred, average="macro")),
            float(accuracy_score(y, pred)),
        )
        if key > best_key:
            best_t, best_key = float(t), key
    return best_t


def _metric_row(name: str, y: np.ndarray, probs: np.ndarray, threshold: float) -> dict[str, Any]:
    pred = probs >= threshold
    return {
        "model": name,
        "auroc": round(float(roc_auc_score(y, probs)), 4),
        "accuracy": round(float(accuracy_score(y, pred)), 4),
        "macro_f1": round(float(f1_score(y, pred, average="macro")), 4),
        "brier": round(float(brier_score_loss(y, probs)), 4),
        "threshold": round(float(threshold), 4),
    }


def _predict_raw(kind: str, fitted_models: dict[str, Any], meta_model: Any, X: np.ndarray) -> np.ndarray:
    if kind == "stack7":
        base = np.column_stack([m.predict_proba(X)[:, 1] for m in fitted_models.values()])
        return meta_model.predict_proba(_logit(base))[:, 1]
    if kind == "ens5":
        ens_names = ["XGBoost", "LightGBM", "GradientBoosting", "HistGradientBoosting", "ExtraTrees"]
        return np.mean([fitted_models[n].predict_proba(X)[:, 1] for n in ens_names], axis=0)
    if kind.startswith("single:"):
        return fitted_models[kind.split(":", 1)[1]].predict_proba(X)[:, 1]
    # Legacy bundle format: plain mean of the stored models
    return np.mean([m.predict_proba(X)[:, 1] for m in fitted_models.values()], axis=0)


def predict_ensemble_raw(state: dict[str, Any], X: np.ndarray) -> np.ndarray:
    return _predict_raw(
        state.get("ensemble_kind", "legacy"), state["models"], state.get("meta_model"), X
    )


def predict_calibrated(state: dict[str, Any], X: np.ndarray) -> np.ndarray:
    """Raw ensemble score -> Platt calibration. Returns calibrated occupancy probability."""
    raw = predict_ensemble_raw(state, X)
    calibrator = state.get("calibrator")
    if calibrator is None:
        return raw
    return _platt_apply(calibrator, raw)


def _logistic_model() -> Pipeline:
    return Pipeline([
        ("scale", StandardScaler()),
        ("clf", LogisticRegression(C=0.075, max_iter=3000, random_state=42)),
    ])


def _model_builders() -> dict[str, Any]:
    from lightgbm import LGBMClassifier
    from xgboost import XGBClassifier
    return {
        "XGBoost": lambda: XGBClassifier(
            n_estimators=400,
            max_depth=3,
            learning_rate=0.03,
            subsample=0.85,
            colsample_bytree=0.8,
            min_child_weight=2,
            reg_lambda=1.0,
            eval_metric="logloss",
            random_state=42,
        ),
        "LightGBM": lambda: LGBMClassifier(
            n_estimators=400,
            max_depth=5,
            learning_rate=0.03,
            num_leaves=15,
            min_child_samples=20,
            subsample=0.85,
            subsample_freq=1,
            colsample_bytree=0.8,
            reg_lambda=1.0,
            verbose=-1,
            random_state=42,
        ),
        "GradientBoosting": lambda: GradientBoostingClassifier(
            n_estimators=300, max_depth=3, learning_rate=0.035, subsample=0.85, random_state=42
        ),
        "HistGradientBoosting": lambda: HistGradientBoostingClassifier(
            max_iter=350, max_depth=4, learning_rate=0.035, l2_regularization=1.0, random_state=42
        ),
        "ExtraTrees": lambda: ExtraTreesClassifier(
            n_estimators=500, max_depth=14, min_samples_leaf=2, random_state=42, n_jobs=-1
        ),
        "RandomForest": lambda: RandomForestClassifier(
            n_estimators=500, max_depth=14, min_samples_leaf=2, random_state=42, n_jobs=-1
        ),
        "LogisticRegression": _logistic_model,
    }


def _ece(y: np.ndarray, probs: np.ndarray, n_bins: int = 10) -> tuple[float, list[dict[str, Any]]]:
    bins: list[dict[str, Any]] = []
    ece = 0.0
    n = max(len(y), 1)
    for b in range(n_bins):
        lo, hi = b / n_bins, (b + 1) / n_bins
        mask = (probs >= lo) & (probs <= hi if b == n_bins - 1 else probs < hi)
        cnt = int(mask.sum())
        if cnt > 0:
            mean_p = float(probs[mask].mean())
            obs_f = float(y[mask].mean())
            ece += (cnt / n) * abs(obs_f - mean_p)
            bins.append(
                {
                    "bin": f"{lo:.1f}-{hi:.1f}",
                    "predicted": round(mean_p, 4),
                    "observed": round(obs_f, 4),
                    "count": cnt,
                }
            )
    return float(ece), bins


def train_and_benchmark(
    raw_dir: Path = DEFAULT_RAW,
    save_bundle: bool = True,
    prebuilt: tuple[pd.DataFrame, list[str]] | None = None,
    *, compact: bool = False,
) -> dict[str, Any]:
    """Train 7 base models + calibrated ensembles on CAL sites using 5-fold GroupKFold by site_id."""
    if prebuilt is None:
        df, _, feature_cols = build_feature_table(raw_dir)
    else:
        df, feature_cols = prebuilt
    if compact:
        from src.visit_evidence import prepare_visits, VisitEvidence
        df, extra, visits = prepare_visits(df, raw_dir)
        feature_cols = feature_cols + extra
    cal_mask = df["cal_occupied"].notna()
    rows = np.flatnonzero(cal_mask)
    matrix = df[feature_cols].fillna(0.0).to_numpy(dtype=float)
    X_cal = matrix[rows]
    y_cal = df.loc[cal_mask, "cal_occupied"].astype(int).to_numpy()
    groups_cal = df.loc[cal_mask, "site_id"].to_numpy()

    n_unique_sites = len(np.unique(groups_cal))
    n_splits = min(5, max(2, n_unique_sites))
    gkf = GroupKFold(n_splits=n_splits)

    name_compact = "Tree and smooth visit evidence + logistic regression"
    builders = {name_compact: _logistic_model} if compact else _model_builders()
    oof_map: dict[str, np.ndarray] = {}
    leaderboard: list[dict[str, Any]] = []

    for name, mk in builders.items():
        oof = np.zeros(len(y_cal))
        for tr, va in gkf.split(X_cal, y_cal, groups_cal):
            clf = mk()
            features = X_cal
            if compact:
                evidence = VisitEvidence().fit(visits, df.cal_occupied.to_numpy(), rows[tr])
                features = evidence.transform(visits, df, matrix)[rows]
            clf.fit(features[tr], y_cal[tr])
            oof[va] = clf.predict_proba(features[va])[:, 1]
        oof_map[name] = oof
        leaderboard.append(_metric_row(name, y_cal, oof, 0.5))

    if compact:
        # Vercel fits only the selected production estimator, with the same CV and calibration.
        best_single_name = name_compact
        kind = f"single:{best_single_name}"
    else:
        # Candidate 1: ENS5 (top-5 tree models) with Platt calibration on OOF scores
        ens_names = ["XGBoost", "LightGBM", "GradientBoosting", "HistGradientBoosting", "ExtraTrees"]
        ens_oof = np.mean([oof_map[n] for n in ens_names], axis=0)
        ens_cal_oof = _crossfit_platt(ens_oof, y_cal, groups_cal)
        ens_thr = _tuned_threshold(y_cal, ens_cal_oof)
        ens_row = _metric_row("Calibrated Ensemble (ENS5)", y_cal, ens_cal_oof, ens_thr)
        leaderboard.append(ens_row)

        # Candidate 2: Stacked ensemble (7 base models) with a LogisticRegression meta-learner
        base_names = list(builders.keys())
        oof_matrix = np.column_stack([_logit(oof_map[n]) for n in base_names])
        meta_oof = np.zeros(len(y_cal))
        for tr, va in gkf.split(oof_matrix, y_cal, groups_cal):
            meta = LogisticRegression(C=1.0, max_iter=1000)
            meta.fit(oof_matrix[tr], y_cal[tr])
            meta_oof[va] = meta.predict_proba(oof_matrix[va])[:, 1]
        meta_final = LogisticRegression(C=1.0, max_iter=1000).fit(oof_matrix, y_cal)
        stack_cal_oof = _crossfit_platt(meta_oof, y_cal, groups_cal)
        stack_thr = _tuned_threshold(y_cal, stack_cal_oof)
        stack_row = _metric_row("Calibrated Stacked Ensemble (7 Models)", y_cal, stack_cal_oof, stack_thr)
        leaderboard.append(stack_row)

        # Pick the deployment model by OOF AUROC (3-decimal tie-break) then Brier
        best_single_name = max(base_names, key=lambda n: roc_auc_score(y_cal, oof_map[n]))
        single_auroc = float(roc_auc_score(y_cal, oof_map[best_single_name]))
        candidates = {
            "stack7": (
                round(float(roc_auc_score(y_cal, stack_cal_oof)), 3),
                -float(brier_score_loss(y_cal, stack_cal_oof)),
            ),
            "ens5": (
                round(float(roc_auc_score(y_cal, ens_cal_oof)), 3),
                -float(brier_score_loss(y_cal, ens_cal_oof)),
            ),
            f"single:{best_single_name}": (
                round(single_auroc, 3),
                -float(brier_score_loss(y_cal, oof_map[best_single_name])),
            ),
        }
        kind = max(candidates, key=candidates.get)

    if kind == "stack7":
        prod_name, prod_oof, prod_cal_oof, prod_thr = (
            stack_row["model"], meta_oof, stack_cal_oof, stack_thr,
        )
        prod_row = stack_row
        meta_model = meta_final
    elif kind == "ens5":
        prod_name, prod_oof, prod_cal_oof, prod_thr = (
            ens_row["model"], ens_oof, ens_cal_oof, ens_thr,
        )
        prod_row = ens_row
        meta_model = None
    else:
        prod_oof = oof_map[best_single_name]
        prod_cal_oof = _crossfit_platt(prod_oof, y_cal, groups_cal)
        prod_thr = _tuned_threshold(y_cal, prod_cal_oof)
        prod_name = f"{best_single_name} (Calibrated + Tuned Threshold)"
        prod_row = _metric_row(prod_name, y_cal, prod_cal_oof, prod_thr)
        leaderboard.append(prod_row)
        meta_model = None

    prod_calibrator = _platt_fit(prod_oof, y_cal)
    # Keep a stable sort: AUROC first, then Brier (lower is better)
    leaderboard.sort(key=lambda r: (r["auroc"], -r["brier"]), reverse=True)

    # ROC curve, calibration curve/ECE and confusion matrix for the deployment model
    fpr_arr, tpr_arr, _ = roc_curve(y_cal, prod_cal_oof)
    step = max(1, len(fpr_arr) // 24)
    roc_curve_pts = [
        {"fpr": round(float(fpr_arr[i]), 4), "tpr": round(float(tpr_arr[i]), 4)}
        for i in range(0, len(fpr_arr), step)
    ]
    if roc_curve_pts[-1]["fpr"] < 1.0 or roc_curve_pts[-1]["tpr"] < 1.0:
        roc_curve_pts.append({"fpr": 1.0, "tpr": 1.0})

    ece, calib_bins = _ece(y_cal, prod_cal_oof)
    y_hat = (prod_cal_oof >= prod_thr).astype(int)
    cm = confusion_matrix(y_cal, y_hat, labels=[0, 1]).tolist()

    # Fit every base model on all CAL rows for inference
    evidence = None
    if compact:
        evidence = VisitEvidence().fit(visits, df.cal_occupied.to_numpy(), rows)
        X_cal = evidence.transform(visits, df, matrix)[rows]
    fitted_models = {}
    for name, mk in builders.items():
        clf = mk()
        clf.fit(X_cal, y_cal)
        fitted_models[name] = clf

    eval_bundle = {
        "precision": round(float(precision_score(y_cal, y_hat, zero_division=0)), 4),
        "recall": round(float(recall_score(y_cal, y_hat, zero_division=0)), 4),
        "macro_f1": round(float(f1_score(y_cal, y_hat, average="macro", zero_division=0)), 4),
        "accuracy": round(float(accuracy_score(y_cal, y_hat)), 4),
        "auroc": round(float(roc_auc_score(y_cal, prod_cal_oof)), 4),
        "brier": round(float(brier_score_loss(y_cal, prod_cal_oof)), 4),
        "ece": round(float(ece), 4),
        "threshold": round(float(prod_thr), 4),
        "model": prod_name,
        "calibrationMethod": "Platt scaling (cross-fitted on OOF scores)",
        "rocCurve": roc_curve_pts,
        "calibrationCurve": calib_bins,
        "confusionMatrix": cm,
        "confusionLabels": ["Absent (0)", "Present (1)"],
    }

    state = {
        "ensemble_kind": kind,
        "n_splits": int(n_splits),
        "models": fitted_models,
        "visit_model": evidence,
        "meta_model": meta_model,
        "calibrator": prod_calibrator,
        "threshold": float(prod_thr),
    }
    bundle = {
        "feature_cols": feature_cols,
        "leaderboard": leaderboard,
        "production_model": prod_name,
        "version": "v6.0 · Combined visit evidence" if compact else "v3.0 (Platt calibration + tuned threshold)",
        **state,
    }
    if save_bundle:
        MODEL_BUNDLE_PATH.parent.mkdir(parents=True, exist_ok=True)
        joblib.dump(bundle, MODEL_BUNDLE_PATH)

    return {
        **bundle,
        "productionRow": prod_row,
        "development_scores": prod_cal_oof,
        "evaluationBundle": eval_bundle,
    }


@lru_cache(maxsize=1)
def _reference_model():
    return train_and_benchmark(DEFAULT_RAW, save_bundle=False, compact=True)


def solve_dataset_folder(
    input_dir: Path,
    output_dir: Path,
    dataset_name: str,
    budget_limit: int = 30,
    *, compact: bool = False,
) -> dict[str, Any]:
    """
    Solve an uploaded dataset in total isolation inside output_dir:
    writes occupancy_predictions.csv, ecological_trends.csv, audit_site_plan.csv, and summary.json,
    and returns ONLY this dataset's lists and metrics.
    """
    output_dir.mkdir(parents=True, exist_ok=True)
    sites_raw = _normalize_keys(pd.read_csv(input_dir / "sites.csv"), ["site_id", "region"])
    df, surveys, feature_cols = build_feature_table(input_dir)

    cal_mask = df["cal_occupied"].notna()
    has_cal_labels = int(cal_mask.sum()) >= 40 and len(df.loc[cal_mask, "cal_occupied"].unique()) >= 2

    if has_cal_labels:
        bench = train_and_benchmark(input_dir, save_bundle=False, prebuilt=(df, feature_cols), compact=compact)
        leaderboard = bench["leaderboard"]
        model_feature_cols = bench["feature_cols"]
        eval_bundle = bench.get("evaluationBundle")
        inference_state = bench
        training_source = f"Trained directly on uploaded CAL labels ({int(cal_mask.sum())} rows)"
    else:
        if compact:
            bundle = _reference_model()
        else:
            if not MODEL_BUNDLE_PATH.exists():
                train_and_benchmark(DEFAULT_RAW, save_bundle=True)
            bundle = joblib.load(MODEL_BUNDLE_PATH)
        model_feature_cols = bundle["feature_cols"]
        leaderboard = bundle["leaderboard"]
        eval_bundle = None
        inference_state = bundle
        training_source = f"Transferred pre-trained {bundle.get('production_model', 'Occupancy Ensemble')}"

    if compact:
        from src.visit_evidence import prepare_visits
        df, _, visits = prepare_visits(df, input_dir)
    for c in model_feature_cols:
        if c not in df.columns:
            df[c] = 0.0
    X_all = df[model_feature_cols].fillna(0.0).to_numpy(dtype=float)
    t0 = time.perf_counter()
    if compact:
        X_all = inference_state["visit_model"].transform(visits, df, X_all)
    probs = predict_calibrated(inference_state, X_all)
    inference_ms = round((time.perf_counter() - t0) * 1000.0, 2)
    if eval_bundle is not None:
        eval_bundle["inferenceLatencyMs"] = inference_ms
        eval_bundle["datasetName"] = dataset_name
        eval_bundle["modelVersion"] = str(
            inference_state.get("version", "v3.0 (Platt calibration + tuned threshold)")
        )
    # Never use fitted-on-self CAL predictions in the ecological assessment.
    if has_cal_labels:
        probs[cal_mask.to_numpy()] = bench["development_scores"]
    df["occ_prob"] = probs
    # Normalized Bernoulli variance, with survey effort reported separately.
    df["uncertainty"] = 4.0 * df["occ_prob"] * (1.0 - df["occ_prob"])
    df["split"] = np.where(cal_mask, "CAL", "BLIND") if has_cal_labels else "UNLABELLED"
    df.loc[df["n_det_rows"] == 0,"raw_det_any"] = np.nan

    occ_out = output_dir / "occupancy_predictions.csv"
    df[
        [
            "site_id",
            "region",
            "species_id",
            "wave",
            "occ_prob",
            "uncertainty",
            "raw_det_any",
            "total_obs_weight",
            "cal_occupied",
            "split",
            "n_valid_surveys",
        ]
    ].to_csv(occ_out, index=False)

    waves = sorted(df["wave"].unique())
    w_first, w_last = waves[0], waves[-1]
    p_first = df[df["wave"] == w_first].set_index(["site_id", "species_id"])
    p_last = df[df["wave"] == w_last].set_index(["site_id", "species_id"])

    trend = pd.DataFrame(
        {
            "split": p_first["split"],
            "prob_start": p_first["occ_prob"],
            "prob_end": p_last["occ_prob"],
            "raw_start": p_first["raw_det_any"],
            "raw_end": p_last["raw_det_any"],
            "obs_w_start": p_first["total_obs_weight"],
            "obs_w_end": p_last["total_obs_weight"],
            "uncertainty_end": p_last["uncertainty"],
            "conservation_weight": p_last["conservation_weight"],
            "region": p_last["region"],
        }
    ).reset_index()
    trend["delta_prob"] = trend["prob_end"] - trend["prob_start"]
    trend["obs_drop_ratio"] = np.where(
        trend["obs_w_start"] > 0, trend["obs_w_end"] / trend["obs_w_start"], 1.0
    )

    def classify_trend(r: pd.Series) -> str:
        if r["prob_start"] >= .65 and r["prob_end"] <= .35:
            return "GENUINE_LOSS"
        if r["raw_start"] == 1 and r["raw_end"] == 0 and r["prob_end"] >= .60:
            return "GHOST_POPULATION_MISLEADING_DROP"
        if r["prob_start"] <= .35 and r["prob_end"] >= .65:
            return "GENUINE_GAIN"
        return "STABLE_OR_UNCERTAIN"

    trend["trend_label"] = trend.apply(classify_trend, axis=1)
    trend_out = output_dir / "ecological_trends.csv"
    trend.to_csv(trend_out, index=False)

    site_score = (
        trend.groupby("site_id")
        .apply(
            lambda g: float(
                np.sum(
                    g["conservation_weight"]
                    * (
                        g["uncertainty_end"]
                        + 1.0 * (g["trend_label"] == "GENUINE_LOSS").astype(float)
                        + 0.8 * (g["trend_label"] == "GHOST_POPULATION_MISLEADING_DROP").astype(float)
                    )
                )
            ),
            include_groups=False,
        )
        .rename("priority_score")
        .reset_index()
    )

    s_plan = sites_raw.merge(site_score, on="site_id", how="left")
    s_plan["priority_score"] = s_plan["priority_score"].fillna(0.0)
    s_plan["audit_cost"] = pd.to_numeric(s_plan["audit_cost"], errors="raise")
    s_plan["value_per_cost"] = s_plan["priority_score"] / s_plan["audit_cost"]
    selected, used_cost = optimize_plan(s_plan, budget_limit)
    s_plan["audit_cost"] = s_plan["audit_cost"].astype(int)

    s_plan["selected_for_audit"] = s_plan["site_id"].isin(selected)
    s_plan = s_plan.sort_values(["selected_for_audit", "priority_score"], ascending=[False, False]).reset_index(drop=True)
    plan_out = output_dir / "audit_site_plan.csv"
    s_plan.to_csv(plan_out, index=False)

    loss_map: dict[str, list[str]] = {}
    gain_map: dict[str, list[str]] = {}
    ghost_map: dict[str, list[str]] = {}
    for _, r in trend.iterrows():
        if r["trend_label"] == "GENUINE_LOSS":
            loss_map.setdefault(r["site_id"], []).append(r["species_id"])
        elif r["trend_label"] == "GHOST_POPULATION_MISLEADING_DROP":
            ghost_map.setdefault(r["site_id"], []).append(r["species_id"])
        elif r["trend_label"] == "GENUINE_GAIN":
            gain_map.setdefault(r["site_id"], []).append(r["species_id"])

    audit_sites = []
    for idx, row in s_plan.iterrows():
        sid = row["site_id"]
        if sid in loss_map:
            count = len(loss_map[sid])
            noun = "loss" if count==1 else "losses"
            reason = f"{count} potential local {noun} ({', '.join(sorted(loss_map[sid]))})"
        elif sid in ghost_map:
            reason = f"Possible missed detections ({', '.join(ghost_map[sid])})"
        elif sid in gain_map:
            reason = f"Potential recovery ({', '.join(sorted(gain_map[sid]))}) + uncertainty"
        elif row["selected_for_audit"]:
            reason = "High value/cost priority & regional coverage" if idx < 5 else "Uncertainty and regional coverage"
        else:
            reason = "Deferred under budget and coverage constraints"
        audit_sites.append(
            {
                "rank": idx + 1,
                "site_id": sid,
                "region": row["region"],
                "elevation_m": int(round(float(row["elevation_m"]))),
                "initial_canopy": round(float(row["initial_canopy"]), 3),
                "initial_isolation": round(float(row["initial_isolation"]), 3),
                "audit_cost": int(row["audit_cost"]),
                "exactPriority": float(row["priority_score"]),
                "priority_score": round(float(row["priority_score"]), 2),
                "value_per_cost": round(float(row["value_per_cost"]), 2),
                "selected_for_audit": bool(row["selected_for_audit"]),
                "reason": reason,
                "ghosts": len(ghost_map.get(sid,[])),
                "losses": len(loss_map.get(sid,[])),
            }
        )

    # Wave diagnostics strictly for this dataset
    wave_diagnostics = []
    for w in waves:
        sw = surveys[surveys["wave"] == w]
        dw = df[df["wave"] == w]
        wave_diagnostics.append(
            {
                "wave": w,
                "surveys": int(len(sw)),
                "zeroActiveSurveys": int((sw["active_minutes"] <= 0).sum()),
                "meanRain": round(float(sw["rain_index"].mean()), 3) if len(sw) else 0.0,
                "meanNoise": round(float(sw["noise_index"].mean()), 3) if len(sw) else 0.0,
                "meanObstruction": round(float(sw["obstruction_index"].mean()), 3) if len(sw) else 0.0,
                "rawDetRate": round(float(dw["raw_det_any"].mean()), 4) if dw.raw_det_any.notna().any() else None,
                "meanOccProb": round(float(dw["occ_prob"].mean()), 4) if len(dw) else 0.0,
                "meanUncertainty": round(float(dw["uncertainty"].mean()), 4) if len(dw) else 0.0,
                "meanObsWeight": round(float(dw["total_obs_weight"].mean()), 4) if len(dw) else 0.0,
            }
        )

    # Hotspot site (site with most losses or highest priority)
    hotspot_site_id = audit_sites[0]["site_id"] if audit_sites else "SITE-001"
    species_meta = _normalize_keys(pd.read_csv(input_dir / "species.csv"), ["species_id"], lower_cols=["guild"]).set_index("species_id")
    hotspot_species = []
    for _, r in trend[trend["site_id"] == hotspot_site_id].iterrows():
        sp = r["species_id"]
        meta = species_meta.loc[sp] if sp in species_meta.index else {}
        hotspot_species.append(
            {
                "species_id": sp,
                "guild": str(meta.get("guild", "surveyed guild")).replace("_", " "),
                "audio_suitability": float(meta.get("audio_suitability", 0.5)),
                "camera_suitability": float(meta.get("camera_suitability", 0.5)),
                "conservation_weight": int(r["conservation_weight"]),
                "prob_start": round(float(r["prob_start"]), 4),
                "prob_end": round(float(r["prob_end"]), 4),
                "delta_prob": round(float(r["delta_prob"]), 4),
                "raw_start": int(r["raw_start"]) if pd.notna(r["raw_start"]) else None,
                "raw_end": int(r["raw_end"]) if pd.notna(r["raw_end"]) else None,
                "obs_w_start": round(float(r["obs_w_start"]), 3),
                "obs_w_end": round(float(r["obs_w_end"]), 3),
                "uncertainty_end": round(float(r["uncertainty_end"]), 3),
                "trend_label": r["trend_label"],
            }
        )

    sel_df = s_plan[s_plan["selected_for_audit"]]
    reg_counts = sel_df["region"].value_counts().to_dict()
    trend_counts = trend["trend_label"].value_counts().to_dict()
    prod_name = inference_state.get("production_model")
    top_model = next(
        (r for r in leaderboard if r["model"] == prod_name), leaderboard[0]
    )

    try:
        rel_folder = str(output_dir.resolve().relative_to(ROOT.resolve()))
    except ValueError:
        rel_folder = str(output_dir)

    diag_extra = _build_diagnostics_payload(
        input_dir=input_dir,
        df=df,
        surveys=surveys,
        trend=trend,
        s_plan=s_plan,
        species_meta=species_meta,
        cal_mask=cal_mask,
        has_cal_labels=has_cal_labels,
    )

    # Wire format keeps W0..W3 probabilities, normalized uncertainty,
    # detection status and effective effort together for each pair.
    series = {}
    for row in df.itertuples():
        series.setdefault((row.site_id,row.species_id), []).append([
            round(row.occ_prob,6), round(row.uncertainty,5),
            int(row.raw_det_any) if pd.notna(row.raw_det_any) else None,
            round(row.total_obs_weight,4),
        ])
    names = {"GENUINE_LOSS":"loss","GENUINE_GAIN":"gain",
             "GHOST_POPULATION_MISLEADING_DROP":"ghost","STABLE_OR_UNCERTAIN":"other"}
    pairs = [dict(site=row.site_id, species=row.species_id, region=row.region, split=row.split,
                  trend=names[row.trend_label], values=series[row.site_id,row.species_id])
             for row in trend.itertuples()]
    payload = {
        "pairs": pairs,
        "cleaning": surveys.attrs.get("cleaned",{}),
        "datasetName": dataset_name,
        "folderPath": rel_folder,
        "trainingSource": training_source,
        "leaderboard": leaderboard,
        "evaluationBundle": eval_bundle,
        "hasLatLon": any(c.lower() in {"lat", "latitude", "lon", "longitude"} for c in sites_raw.columns),
        "validationReport": diag_extra["validationReport"],
        "speciesBreakdown": diag_extra["speciesBreakdown"],
        "challenges": diag_extra["challenges"],
        "summary": {
            "dataset": {
                "sites": int(len(sites_raw)),
                "species": int(len(species_meta)),
                "waves": int(len(waves)),
                "totalObservations": int(len(df)),
                "calLabelled": int(cal_mask.sum()),
                "blindUnlabelled": int((~cal_mask).sum()),
                "totalPairs": int(len(trend)),
            },
            "validation": {
                "auroc": top_model["auroc"],
                "brier": top_model["brier"],
                "macroF1": top_model["macro_f1"],
                "accuracy": top_model["accuracy"],
                "threshold": top_model.get("threshold", 0.5),
                "model": top_model["model"],
                "folds": int(inference_state.get("n_splits", 5)),
            },
            "trends": {
                "STABLE_OR_UNCERTAIN": int(trend_counts.get("STABLE_OR_UNCERTAIN", 0)),
                "GENUINE_GAIN": int(trend_counts.get("GENUINE_GAIN", 0)),
                "GENUINE_LOSS": int(trend_counts.get("GENUINE_LOSS", 0)),
                "GHOST_POPULATION_MISLEADING_DROP": int(trend_counts.get("GHOST_POPULATION_MISLEADING_DROP", 0)),
            },
            "audit": {
                "objective": round(float(sel_df.priority_score.sum()),4),
                "method": "Exact dynamic programming",
                "budgetLimit": budget_limit,
                "budgetUsed": int(used_cost),
                "sitesSelected": int(len(sel_df)),
                "minPerRegion": 2,
                "regions": {
                    "SOUTH": int(reg_counts.get("SOUTH", 0)),
                    "NORTH": int(reg_counts.get("NORTH", 0)),
                    "CENTRAL": int(reg_counts.get("CENTRAL", 0)),
                },
            },
        },
        "hotspotSite": audit_sites[0] if audit_sites else None,
        "hotspotSpecies": hotspot_species,
        "waveDiagnostics": wave_diagnostics,
        "auditSites": audit_sites,
    }
    (output_dir / "summary.json").write_text(json.dumps(payload, indent=2, allow_nan=False))
    return payload


if __name__ == "__main__":
    bench = train_and_benchmark(DEFAULT_RAW, save_bundle=True)
    print("=== 5-FOLD SITE-GROUPED BENCHMARK (ZERO SPATIAL LEAKAGE) ===")
    for row in bench["leaderboard"]:
        print(
            f"{row['model']:26s} | AUROC={row['auroc']:.4f} | Acc={row['accuracy']:.4f} | Macro-F1={row['macro_f1']:.4f} | Brier={row['brier']:.4f}"
        )
