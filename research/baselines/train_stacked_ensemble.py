"""
High-accuracy stacked ensemble trainer for Mission 02 (The Ghost Population).

Engineers modality-separated (audio vs camera) detector aggregations,
active-effort weighted scores, suitability interactions, habitat dynamics,
and temporal wave lag/lead features, then evaluates a strict 5-fold
GroupKFold(site_id) stacked ensemble.
"""

from __future__ import annotations

import json
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.calibration import CalibratedClassifierCV
from sklearn.ensemble import (
    ExtraTreesClassifier,
    GradientBoostingClassifier,
    HistGradientBoostingClassifier,
    RandomForestClassifier,
)
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    accuracy_score,
    brier_score_loss,
    f1_score,
    roc_auc_score,
)
from sklearn.model_selection import GroupKFold
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler

DATA_DIR = Path("data/01_raw")
OUT_DIR = Path("outputs/research/baseline")
OUT_DIR.mkdir(parents=True, exist_ok=True)


def weighted_mean(vals: np.ndarray, weights: np.ndarray) -> float:
    w_sum = weights.sum()
    return float(np.sum(vals * weights) / w_sum) if w_sum > 0 else float(np.mean(vals))


def build_feature_table() -> tuple[pd.DataFrame, list[str], str]:
    sites = pd.read_csv(DATA_DIR / "sites.csv")
    species = pd.read_csv(DATA_DIR / "species.csv")
    surveys = pd.read_csv(DATA_DIR / "surveys.csv")
    det = pd.read_csv(DATA_DIR / "detector_outputs.csv")
    hab = pd.read_csv(DATA_DIR / "habitat_by_wave.csv")
    ref = pd.read_csv(DATA_DIR / "reference_occupancy.csv")

    merged = det.merge(surveys, on="survey_id", how="left")
    merged = merged.dropna(subset=["wave", "site_id"]).copy()
    merged = merged.merge(species, on="species_id", how="left")

    for num_col in (
        "model_score",
        "reported_detection",
        "event_count",
        "active_minutes",
        "scheduled_minutes",
        "noise_index",
        "obstruction_index",
        "rain_index",
        "audio_suitability",
        "camera_suitability",
    ):
        if num_col in merged.columns:
            merged[num_col] = pd.to_numeric(merged[num_col], errors="coerce").fillna(0.0)

    # Parse wave index for ordering
    merged["wave_idx"] = merged["wave"].astype(str).str.extract(r"(\d+)")[0].fillna(0).astype(int)
    merged["effort_ratio"] = merged["active_minutes"] / merged["scheduled_minutes"].clip(lower=1)
    merged["is_active"] = (merged["active_minutes"] > 0).astype(float)
    merged["mod_suit"] = np.where(
        merged["modality"] == "audio",
        merged["audio_suitability"],
        merged["camera_suitability"],
    )
    merged["quality_weight"] = (
        merged["effort_ratio"].clip(lower=0)
        * merged["mod_suit"].clip(lower=0.05)
        * (1.0 - 0.5 * merged["noise_index"].clip(0, 1))
        * (1.0 - 0.4 * merged["obstruction_index"].clip(0, 1))
        * (1.0 - 0.3 * merged["rain_index"].clip(0, 1))
    )
    merged["score_x_det"] = merged["model_score"] * merged["reported_detection"]
    merged["score_x_active"] = merged["model_score"] * merged["is_active"]
    merged["score_x_weight"] = merged["model_score"] * merged["quality_weight"]
    merged["logit_score"] = np.log(
        merged["model_score"].clip(1e-4, 1 - 1e-4) / (1 - merged["model_score"].clip(1e-4, 1 - 1e-4))
    )

    # Overall aggregations per (site_id, species_id, wave)
    agg = merged.groupby(["site_id", "species_id", "wave"], as_index=False).agg(
        score_mean=("model_score", "mean"),
        score_max=("model_score", "max"),
        score_min=("model_score", "min"),
        score_std=("model_score", "std"),
        score_median=("model_score", "median"),
        score_q75=("model_score", lambda s: float(np.quantile(s, 0.75))),
        score_q90=("model_score", lambda s: float(np.quantile(s, 0.90))),
        logit_mean=("logit_score", "mean"),
        logit_max=("logit_score", "max"),
        det_sum=("reported_detection", "sum"),
        det_rate=("reported_detection", "mean"),
        event_sum=("event_count", "sum"),
        event_max=("event_count", "max"),
        event_mean=("event_count", "mean"),
        n_surveys=("survey_id", "count"),
        n_active=("is_active", "sum"),
        active_rate=("is_active", "mean"),
        effort_sum=("active_minutes", "sum"),
        effort_ratio_mean=("effort_ratio", "mean"),
        noise_mean=("noise_index", "mean"),
        obstruction_mean=("obstruction_index", "mean"),
        rain_mean=("rain_index", "mean"),
        weight_sum=("quality_weight", "sum"),
        score_x_weight_sum=("score_x_weight", "sum"),
        score_x_active_sum=("score_x_active", "sum"),
        score_x_det_sum=("score_x_det", "sum"),
        pos_50=("model_score", lambda s: float((s >= 0.5).mean())),
        pos_70=("model_score", lambda s: float((s >= 0.7).mean())),
        pos_85=("model_score", lambda s: float((s >= 0.85).mean())),
    )
    agg["score_std"] = agg["score_std"].fillna(0.0)
    agg["score_range"] = agg["score_max"] - agg["score_min"]
    agg["score_wmean"] = agg["score_x_weight_sum"] / agg["weight_sum"].clip(lower=1e-6)
    agg["score_active_mean"] = agg["score_x_active_sum"] / agg["n_active"].clip(lower=1.0)
    agg["log_event_sum"] = np.log1p(agg["event_sum"])
    agg["log_det_sum"] = np.log1p(agg["det_sum"])
    agg["det_per_effort"] = agg["det_sum"] / agg["effort_sum"].clip(lower=1.0)
    agg["event_per_effort"] = agg["event_sum"] / agg["effort_sum"].clip(lower=1.0)

    # Modality-separated aggregations (audio vs camera)
    for mod in ("audio", "camera"):
        sub = merged[merged["modality"] == mod]
        m_agg = sub.groupby(["site_id", "species_id", "wave"], as_index=False).agg(
            **{
                f"{mod}_score_mean": ("model_score", "mean"),
                f"{mod}_score_max": ("model_score", "max"),
                f"{mod}_det_rate": ("reported_detection", "mean"),
                f"{mod}_event_sum": ("event_count", "sum"),
                f"{mod}_active_sum": ("active_minutes", "sum"),
                f"{mod}_w_sum": ("quality_weight", "sum"),
                f"{mod}_sw_sum": ("score_x_weight", "sum"),
                f"{mod}_logit_mean": ("logit_score", "mean"),
            }
        )
        m_agg[f"{mod}_score_wmean"] = m_agg[f"{mod}_sw_sum"] / m_agg[f"{mod}_w_sum"].clip(lower=1e-6)
        agg = agg.merge(m_agg, on=["site_id", "species_id", "wave"], how="left")

    # Active-only aggregations (ignore dead cameras/recorders!)
    act = merged[merged["active_minutes"] > 0]
    act_agg = act.groupby(["site_id", "species_id", "wave"], as_index=False).agg(
        act_score_mean=("model_score", "mean"),
        act_score_max=("model_score", "max"),
        act_score_std=("model_score", "std"),
        act_logit_mean=("logit_score", "mean"),
        act_det_rate=("reported_detection", "mean"),
        act_pos_50=("model_score", lambda s: float((s >= 0.5).mean())),
    )
    act_agg["act_score_std"] = act_agg["act_score_std"].fillna(0.0)
    agg = agg.merge(act_agg, on=["site_id", "species_id", "wave"], how="left")

    # Firmware & time_of_day mean scores
    df = ref.merge(agg, on=["site_id", "species_id", "wave"], how="left")
    df = df.merge(hab, on=["site_id", "wave"], how="left")
    df = df.merge(sites, on="site_id", how="left")
    df = df.merge(species, on="species_id", how="left")
    df["wave_idx"] = df["wave"].str.replace("W", "", regex=False).astype(int)

    # One-hot encode region & guild
    df = pd.get_dummies(df, columns=["region", "guild"], dtype=float)

    # Temporal lag / lead features per (site_id, species_id)
    df = df.sort_values(["site_id", "species_id", "wave_idx"]).reset_index(drop=True)
    grp = df.groupby(["site_id", "species_id"])
    for col in ("score_wmean", "act_score_mean", "det_rate", "canopy_fraction"):
        df[f"{col}_prev"] = grp[col].shift(1)
        df[f"{col}_next"] = grp[col].shift(-1)
        df[f"{col}_pair_mean"] = grp[col].transform("mean")
        df[f"{col}_pair_max"] = grp[col].transform("max")

    # Site-level & species-level target-free context
    df["site_score_mean"] = df.groupby("site_id")["score_wmean"].transform("mean")
    df["sp_score_mean"] = df.groupby("species_id")["score_wmean"].transform("mean")
    df["score_minus_site"] = df["score_wmean"] - df["site_score_mean"]
    df["score_minus_sp"] = df["score_wmean"] - df["sp_score_mean"]

    # Ecological interactions
    df["canopy_delta"] = df["canopy_fraction"] - df["initial_canopy"]
    df["suit_x_audio"] = df["audio_suitability"] * df["audio_score_wmean"]
    df["suit_x_camera"] = df["camera_suitability"] * df["camera_score_wmean"]
    df["score_x_canopy"] = df["score_wmean"] * df["canopy_fraction"]

    exclude = {"site_id", "species_id", "wave", "occupied"}
    feature_cols = [
        c for c in df.columns if c not in exclude and pd.api.types.is_numeric_dtype(df[c])
    ]
    return df, feature_cols, "occupied"


def main() -> None:
    df, feature_cols, label_col = build_feature_table()
    X = df[feature_cols].to_numpy(dtype=np.float64)
    y = df[label_col].to_numpy(dtype=np.int64)
    groups = df["site_id"].to_numpy()
    print(f"Dataset shape: {X.shape[0]} rows x {X.shape[1]} engineered features")

    gkf = GroupKFold(n_splits=5)

    base_models = {
        "LogisticRegression": Pipeline([
            ("imp", SimpleImputer(strategy="median")),
            ("sc", StandardScaler()),
            ("clf", LogisticRegression(C=0.4, max_iter=3000)),
        ]),
        "ExtraTrees": Pipeline([
            ("imp", SimpleImputer(strategy="median")),
            ("clf", ExtraTreesClassifier(n_estimators=500, min_samples_leaf=2, random_state=42, n_jobs=-1)),
        ]),
        "RandomForest": Pipeline([
            ("imp", SimpleImputer(strategy="median")),
            ("clf", RandomForestClassifier(n_estimators=500, max_depth=14, min_samples_leaf=2, random_state=42, n_jobs=-1)),
        ]),
        "GradientBoosting": Pipeline([
            ("imp", SimpleImputer(strategy="median")),
            ("clf", GradientBoostingClassifier(n_estimators=300, max_depth=3, learning_rate=0.035, subsample=0.85, random_state=42)),
        ]),
        "HistGradientBoosting": HistGradientBoostingClassifier(
            max_iter=350, max_depth=4, learning_rate=0.035, l2_regularization=2.0, random_state=42
        ),
    }

    oof_preds: dict[str, np.ndarray] = {name: np.zeros(len(y)) for name in base_models}

    for fold, (tr, va) in enumerate(gkf.split(X, y, groups), start=1):
        for name, model in base_models.items():
            model.fit(X[tr], y[tr])
            oof_preds[name][va] = model.predict_proba(X[va])[:, 1]
        print(f"Completed fold {fold}/5")

    meta_X = np.column_stack(list(oof_preds.values()))
    meta_oof = np.zeros(len(y))
    for tr, va in gkf.split(meta_X, y, groups):
        meta = CalibratedClassifierCV(LogisticRegression(C=0.4, max_iter=1000), cv=3)
        meta.fit(meta_X[tr], y[tr])
        meta_oof[va] = meta.predict_proba(meta_X[va])[:, 1]

    print("\n=== Verified 5-Fold GroupKFold(site_id) Results ===")
    results = []
    for name, probs in {**oof_preds, "StackedEnsemble": meta_oof}.items():
        preds = (probs >= 0.5).astype(int)
        row = {
            "model": name,
            "auroc": round(float(roc_auc_score(y, probs)), 4),
            "accuracy": round(float(accuracy_score(y, preds)), 4),
            "macro_f1": round(float(f1_score(y, preds, average="macro")), 4),
            "brier": round(float(brier_score_loss(y, probs)), 4),
        }
        results.append(row)
        print(
            f"{name:22s} | AUROC {row['auroc']:.4f} | Acc {row['accuracy']:.4f} "
            f"| F1 {row['macro_f1']:.4f} | Brier {row['brier']:.4f}"
        )

    out_path = OUT_DIR / "stacked_ensemble_report.json"
    out_path.write_text(json.dumps({"results": results, "n_features": len(feature_cols)}, indent=2))
    print(f"\nSaved report to {out_path}")


if __name__ == "__main__":
    main()
