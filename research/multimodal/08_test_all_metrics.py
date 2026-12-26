import json
from pathlib import Path
import numpy as np
import pandas as pd
from sklearn.metrics import (
    accuracy_score,
    average_precision_score,
    balanced_accuracy_score,
    brier_score_loss,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
    roc_auc_score,
)

def main():
    pred_path = Path("outputs/research/media/pipeline_predictions.csv")
    base_path = Path("outputs/research/media/baseline_comparison.json")
    run_path = Path("outputs/research/media/run_all_summary.json")

    if not pred_path.exists():
        raise FileNotFoundError("Run `python3 research/multimodal/run_all.py` first.")

    df = pd.read_csv(pred_path)
    base = json.loads(base_path.read_text()) if base_path.exists() else {}
    run_sum = json.loads(run_path.read_text()) if run_path.exists() else {}

    # 1. Known-species classification metrics (on rows whose ground_truth is a known species)
    known_df = df[~df["ground_truth"].isin(["UNKNOWN", "NOISE"])].copy()
    y_true = known_df["ground_truth"].values
    y_pred = known_df["predicted_class"].values
    labels_sorted = sorted(set(y_true) | set(y_pred))

    known_metrics = {
        "n_known_samples": int(len(known_df)),
        "accuracy": round(float(accuracy_score(y_true, y_pred)), 4),
        "balanced_accuracy": round(float(balanced_accuracy_score(y_true, y_pred)), 4),
        "precision_macro": round(float(precision_score(y_true, y_pred, average="macro", zero_division=0)), 4),
        "recall_macro": round(float(recall_score(y_true, y_pred, average="macro", zero_division=0)), 4),
        "macro_f1": round(float(f1_score(y_true, y_pred, average="macro", zero_division=0)), 4),
        "confusion_matrix_labels": labels_sorted,
        "confusion_matrix": confusion_matrix(y_true, y_pred, labels=labels_sorted).tolist(),
    }

    # 2. Open-set recognition metrics (0 = known, 1 = unknown/noise)
    y_osr_true = df["ground_truth"].isin(["UNKNOWN", "NOISE"]).astype(int).values
    y_osr_pred = (df["status"] != "KNOWN_SPECIES").astype(int).values
    novelty_score = 1.0 - df["confidence"].fillna(0.0).values

    osr_metrics = {
        "auroc": round(float(roc_auc_score(y_osr_true, novelty_score)), 4),
        "aupr": round(float(average_precision_score(y_osr_true, novelty_score)), 4),
        "unknown_detection_recall": round(float(recall_score(y_osr_true, y_osr_pred, zero_division=0)), 4),
        "known_rejection_rate": round(float(np.mean(y_osr_pred[y_osr_true == 0])), 4),
        "brier_score_osr": round(float(brier_score_loss(y_osr_true, np.clip(novelty_score, 0.0, 1.0))), 4),
    }

    # 3. Clustering & Allometry summary
    allom_valid = df["allometry_score"].dropna()
    cluster_allom = {
        "unknown_clusters_found": run_sum.get("unknown_clusters_found"),
        "unknown_silhouette": run_sum.get("unknown_silhouette"),
        "allometry_mean_score": round(float(allom_valid.mean()), 4) if len(allom_valid) else None,
        "allometry_flags": int(df["allometry_flag"].sum()),
    }

    report = {
        "known_species_metrics": known_metrics,
        "open_set_metrics": osr_metrics,
        "clustering_and_allometry": cluster_allom,
        "baseline_cv_models": {
            "audio_best": base.get("audio", {}).get("best_model"),
            "audio_macro_f1": base.get("audio", {}).get("best_macro_f1"),
            "image_best": base.get("image", {}).get("best_model"),
            "image_macro_f1": base.get("image", {}).get("best_macro_f1"),
        },
    }

    out_path = Path("outputs/research/media/all_metrics_report.json")
    out_path.write_text(json.dumps(report, indent=2))
    print(json.dumps(report, indent=2))
    print(f"\nSaved -> {out_path}")

if __name__ == "__main__":
    main()
