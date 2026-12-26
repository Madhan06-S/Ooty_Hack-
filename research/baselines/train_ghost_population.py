import json
from pathlib import Path
import numpy as np
import pandas as pd
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import roc_auc_score, brier_score_loss, f1_score
from sklearn.model_selection import GroupKFold

RAW = Path("data/01_raw")
OUT = Path("outputs/research/baseline")
OUT.mkdir(parents=True, exist_ok=True)

def main():
    sites = pd.read_csv(RAW / "sites.csv")
    species = pd.read_csv(RAW / "species.csv")
    habitat = pd.read_csv(RAW / "habitat_by_wave.csv")
    surveys = pd.read_csv(RAW / "surveys.csv")
    det = pd.read_csv(RAW / "detector_outputs.csv")
    ref = pd.read_csv(RAW / "reference_occupancy.csv")

    # Normalize reported_detection (handles strings like "true"/"false", "1"/"0", etc.)
    _det_map = {"1": 1.0, "1.0": 1.0, "true": 1.0, "yes": 1.0,
                "0": 0.0, "0.0": 0.0, "false": 0.0, "no": 0.0}
    det["reported_detection"] = (
        det["reported_detection"].astype(str).str.strip().str.lower().map(_det_map)
    )
    det["model_score"] = pd.to_numeric(det["model_score"], errors="coerce")

    print(f"[Load] sites={len(sites)}, species={len(species)}, habitat={len(habitat)}, "
          f"surveys={len(surveys)}, det={len(det)}, ref_CAL={len(ref)}")

    # 1. Clean survey reliability: zero/missing active_minutes = uninformative effort
    surveys["active_minutes"] = surveys["active_minutes"].fillna(0.0)
    surveys["valid_survey"] = (surveys["active_minutes"] > 0).astype(int)
    for col in ["noise_index", "obstruction_index", "rain_index"]:
        surveys[col] = surveys[col].fillna(surveys[col].median())

    surveys["effort_frac"] = np.clip(surveys["active_minutes"] / surveys["scheduled_minutes"].replace(0, np.nan), 0, 1).fillna(0)
    surveys["env_quality"] = np.clip(
        1.0 - 0.35 * surveys["noise_index"] - 0.35 * surveys["obstruction_index"] - 0.30 * surveys["rain_index"],
        0.05, 1.0
    )

    # 2. Merge detector outputs with survey + species suitability
    d = det.merge(
        surveys[["survey_id", "site_id", "wave", "modality", "valid_survey", "effort_frac", "env_quality", "noise_index", "obstruction_index", "rain_index"]],
        on="survey_id", how="left"
    ).merge(species, on="species_id", how="left")

    d["mod_suit"] = np.where(d["modality"] == "audio", d["audio_suitability"], d["camera_suitability"])
    d["obs_weight"] = d["valid_survey"] * d["effort_frac"] * d["env_quality"] * d["mod_suit"]

    # Treat NaN detection/score on invalid surveys as missing evidence (not absence)
    d["det_valid"] = (d["valid_survey"] == 1) & d["reported_detection"].notna()
    d["score_valid"] = (d["valid_survey"] == 1) & d["model_score"].notna()

    # 3. Aggregate to (site_id, species_id, wave)
    def agg_group(g):
        w_det = np.asarray(g.loc[g["det_valid"], "obs_weight"], dtype=float)
        y_det = np.asarray(g.loc[g["det_valid"], "reported_detection"], dtype=float)
        w_sc = np.asarray(g.loc[g["score_valid"], "obs_weight"], dtype=float)
        y_sc = np.asarray(g.loc[g["score_valid"], "model_score"], dtype=float)
        return pd.Series({
            "n_surveys": len(g),
            "n_valid_surveys": int(g["valid_survey"].sum()),
            "total_obs_weight": float(g["obs_weight"].sum()),
            "weighted_det_rate": float(np.average(y_det, weights=w_det)) if w_det.sum() > 0 else 0.0,
            "weighted_model_score": float(np.average(y_sc, weights=w_sc)) if w_sc.sum() > 0 else 0.0,
            "max_model_score": float(np.nanmax(y_sc)) if len(y_sc) > 0 else 0.0,
            "raw_det_any": int(np.nansum(y_det) > 0) if len(y_det) > 0 else 0,
            "mean_env_quality": float(g["env_quality"].mean()),
            "mean_effort": float(g["effort_frac"].mean()),
            "mean_noise": float(g["noise_index"].mean()),
            "mean_obstruction": float(g["obstruction_index"].mean()),
        })

    agg = d.groupby(["site_id", "species_id", "wave"], as_index=False).apply(agg_group, include_groups=False)

    # Full grid of all site x species x wave
    waves = sorted(habitat["wave"].unique())
    grid = (
        sites[["site_id", "region", "elevation_m", "initial_canopy", "initial_isolation", "audit_cost"]]
        .assign(_k=1)
        .merge(species.assign(_k=1), on="_k")
        .merge(pd.DataFrame({"wave": waves, "_k": 1}), on="_k")
        .drop(columns="_k")
    )

    df = grid.merge(habitat, on=["site_id", "wave"], how="left").merge(agg, on=["site_id", "species_id", "wave"], how="left")
    for col in ["canopy_fraction", "fragmentation", "disturbance_index", "water_availability"]:
        df[col] = df[col].fillna(df[col].median())
    for col in ["n_surveys", "n_valid_surveys", "total_obs_weight", "weighted_det_rate",
                "weighted_model_score", "max_model_score", "raw_det_any", "mean_env_quality",
                "mean_effort", "mean_noise", "mean_obstruction"]:
        df[col] = df[col].fillna(0.0)

    # Merge CAL labels only
    df = df.merge(ref.rename(columns={"occupied": "cal_occupied"}), on=["site_id", "species_id", "wave"], how="left")
    cal_mask = df["cal_occupied"].notna()
    print(f"[Grid] total={len(df)} (CAL labelled={int(cal_mask.sum())}, BLIND/unlabelled={int((~cal_mask).sum())})")

    # 4. Feature matrix
    feature_cols = [
        "elevation_m", "initial_canopy", "initial_isolation",
        "canopy_fraction", "fragmentation", "disturbance_index", "water_availability",
        "audio_suitability", "camera_suitability",
        "n_valid_surveys", "total_obs_weight", "weighted_det_rate",
        "weighted_model_score", "max_model_score", "mean_env_quality", "mean_effort",
        "mean_noise", "mean_obstruction",
    ]
    X_all = df[feature_cols].fillna(0.0).values
    X_cal = X_all[cal_mask]
    y_cal = df.loc[cal_mask, "cal_occupied"].astype(int).values
    groups_cal = df.loc[cal_mask, "site_id"].values

    # Standardize using CAL stats only (no leakage)
    mu = X_cal.mean(axis=0)
    sd = np.where(X_cal.std(axis=0) < 1e-6, 1.0, X_cal.std(axis=0))
    X_cal_s = (X_cal - mu) / sd
    X_all_s = (X_all - mu) / sd

    # 5. GroupKFold CV by site_id (prevents spatial leakage)
    gkf = GroupKFold(n_splits=5)
    oof_probs = np.zeros(len(y_cal))
    for tr, va in gkf.split(X_cal_s, y_cal, groups_cal):
        clf = LogisticRegression(max_iter=1000, C=1.0, random_state=42)
        clf.fit(X_cal_s[tr], y_cal[tr])
        oof_probs[va] = clf.predict_proba(X_cal_s[va])[:, 1]

    cv_auroc = round(float(roc_auc_score(y_cal, oof_probs)), 4)
    cv_brier = round(float(brier_score_loss(y_cal, oof_probs)), 4)
    cv_f1 = round(float(f1_score(y_cal, (oof_probs >= 0.5).astype(int), average="macro")), 4)
    print(f"[CAL Site-Grouped 5-Fold CV] AUROC={cv_auroc} | Brier={cv_brier} | Macro-F1={cv_f1}")

    # Refit on all CAL sites and predict full grid
    final_clf = LogisticRegression(max_iter=1000, C=1.0, random_state=42)
    final_clf.fit(X_cal_s, y_cal)
    df["occ_prob"] = final_clf.predict_proba(X_all_s)[:, 1]
    # Uncertainty: highest near p=0.5, scaled up when observation weight is low
    df["uncertainty"] = 4.0 * df["occ_prob"] * (1.0 - df["occ_prob"]) * np.exp(-0.15 * df["total_obs_weight"])

    occ_out = OUT / "occupancy_predictions.csv"
    df[["site_id", "region", "species_id", "wave", "occ_prob", "uncertainty",
        "raw_det_any", "total_obs_weight", "cal_occupied"]].to_csv(occ_out, index=False)

    # 6. Identify genuine species losses vs misleading (ghost) detection drops (W0 -> latest wave)
    w_first, w_last = waves[0], waves[-1]
    p_first = df[df["wave"] == w_first].set_index(["site_id", "species_id"])
    p_last = df[df["wave"] == w_last].set_index(["site_id", "species_id"])

    trend = pd.DataFrame({
        "prob_start": p_first["occ_prob"],
        "prob_end": p_last["occ_prob"],
        "raw_start": p_first["raw_det_any"],
        "raw_end": p_last["raw_det_any"],
        "obs_w_start": p_first["total_obs_weight"],
        "obs_w_end": p_last["total_obs_weight"],
        "uncertainty_end": p_last["uncertainty"],
        "conservation_weight": p_last["conservation_weight"],
        "region": p_last["region"],
    }).reset_index()

    trend["delta_prob"] = trend["prob_end"] - trend["prob_start"]
    trend["obs_drop_ratio"] = np.where(trend["obs_w_start"] > 0, trend["obs_w_end"] / trend["obs_w_start"], 1.0)

    def classify_trend(r):
        if r["delta_prob"] <= -0.25:
            return "GENUINE_LOSS"
        if (r["raw_start"] == 1 and r["raw_end"] == 0) and (r["prob_end"] >= 0.45):
            return "GHOST_POPULATION_MISLEADING_DROP"
        if r["delta_prob"] >= 0.25:
            return "GENUINE_GAIN"
        return "STABLE_OR_UNCERTAIN"

    trend["trend_label"] = trend.apply(classify_trend, axis=1)
    trend_out = OUT / "ecological_trends.csv"
    trend.to_csv(trend_out, index=False)
    print("\n[Trend Summary W0 -> W3]")
    print(trend["trend_label"].value_counts().to_string())

    # 7. Optimize field-verification site selection: budget <= 30, >= 2 sites per region
    site_score = trend.groupby("site_id").apply(
        lambda g: float(np.sum(
            g["conservation_weight"] * (
                g["uncertainty_end"] +
                1.0 * (g["trend_label"] == "GENUINE_LOSS").astype(float) +
                0.8 * (g["trend_label"] == "GHOST_POPULATION_MISLEADING_DROP").astype(float)
            )
        )),
        include_groups=False
    ).rename("priority_score").reset_index()

    s_plan = sites.merge(site_score, on="site_id", how="left")
    s_plan["priority_score"] = s_plan["priority_score"].fillna(0.0)
    s_plan["value_per_cost"] = s_plan["priority_score"] / s_plan["audit_cost"].replace(0, 1)

    BUDGET = 30
    selected = []
    used_cost = 0

    # Step A: Guarantee at least 2 cheapest high-value sites per region
    for reg, g in s_plan.groupby("region"):
        picks = g.sort_values(["audit_cost", "value_per_cost"], ascending=[True, False]).head(2)
        for _, row in picks.iterrows():
            selected.append(row["site_id"])
            used_cost += int(row["audit_cost"])

    # Step B: Greedily fill remaining budget by highest value_per_cost
    rem = s_plan[~s_plan["site_id"].isin(selected)].sort_values("value_per_cost", ascending=False)
    for _, row in rem.iterrows():
        c = int(row["audit_cost"])
        if used_cost + c <= BUDGET:
            selected.append(row["site_id"])
            used_cost += c

    s_plan["selected_for_audit"] = s_plan["site_id"].isin(selected)
    plan_out = OUT / "audit_site_plan.csv"
    s_plan.sort_values(["selected_for_audit", "priority_score"], ascending=[False, False]).to_csv(plan_out, index=False)

    sel_df = s_plan[s_plan["selected_for_audit"]]
    summary = {
        "cal_cv_auroc": cv_auroc,
        "cal_cv_brier": cv_brier,
        "cal_cv_macro_f1": cv_f1,
        "trends": trend["trend_label"].value_counts().to_dict(),
        "audit_budget_limit": BUDGET,
        "audit_cost_used": int(used_cost),
        "audit_sites_selected": int(len(sel_df)),
        "audit_regions_count": sel_df["region"].value_counts().to_dict(),
        "outputs": {
            "occupancy_predictions": str(occ_out),
            "ecological_trends": str(trend_out),
            "audit_site_plan": str(plan_out),
        },
    }
    (OUT / "ghost_population_summary.json").write_text(json.dumps(summary, indent=2))
    print("\n=== MISSION 02 SUMMARY ===")
    print(json.dumps(summary, indent=2))

if __name__ == "__main__":
    main()
