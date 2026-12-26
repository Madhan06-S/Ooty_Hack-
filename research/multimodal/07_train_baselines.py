import json
from pathlib import Path
import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, f1_score, precision_score, recall_score
from sklearn.model_selection import StratifiedKFold
from sklearn.neural_network import MLPClassifier
from sklearn.svm import SVC

RANDOM_SEED = 42

def get_models():
    return {
        "logistic_regression": LogisticRegression(max_iter=1000, random_state=RANDOM_SEED),
        "svm_rbf": SVC(kernel="rbf", probability=True, random_state=RANDOM_SEED),
        "random_forest": RandomForestClassifier(n_estimators=100, random_state=RANDOM_SEED),
        "mlp_small": MLPClassifier(hidden_layer_sizes=(64,), max_iter=500, random_state=RANDOM_SEED),
    }

def evaluate_modality(modality: str, emb_path: str, manifest_csv: str):
    if not Path(emb_path).exists():
        print(f"[Skip] {modality}: missing {emb_path}")
        return None

    embs = np.load(emb_path, allow_pickle=True).item()
    df = pd.read_csv(manifest_csv)

    # Keep only known species (exclude UNKNOWN and NOISE from supervised training)
    known_df = df[~df["species_label"].isin(["UNKNOWN", "NOISE"])].copy()
    ordered_ids = [oid for oid in known_df["observation_id"] if oid in embs]
    if len(ordered_ids) < 6:
        print(f"[Skip] {modality}: only {len(ordered_ids)} labelled samples available (need >= 6).")
        return None

    X = np.vstack([embs[oid] for oid in ordered_ids])
    y = np.array([known_df.loc[known_df["observation_id"] == oid, "species_label"].values[0] for oid in ordered_ids])
    classes = sorted(set(y))
    n_splits = min(3, min(np.sum(y == c) for c in classes))
    if n_splits < 2:
        print(f"[Skip] {modality}: not enough samples per class for StratifiedKFold.")
        return None

    skf = StratifiedKFold(n_splits=n_splits, shuffle=True, random_state=RANDOM_SEED)
    results = {}
    best_name, best_f1, best_model = None, -1.0, None

    for name, clf in get_models().items():
        y_true_all, y_pred_all = [], []
        for tr_idx, va_idx in skf.split(X, y):
            clf.fit(X[tr_idx], y[tr_idx])
            preds = clf.predict(X[va_idx])
            y_true_all.extend(y[va_idx])
            y_pred_all.extend(preds)

        macro_f1 = round(float(f1_score(y_true_all, y_pred_all, average="macro", zero_division=0)), 4)
        results[name] = {
            "accuracy": round(float(accuracy_score(y_true_all, y_pred_all)), 4),
            "precision_macro": round(float(precision_score(y_true_all, y_pred_all, average="macro", zero_division=0)), 4),
            "recall_macro": round(float(recall_score(y_true_all, y_pred_all, average="macro", zero_division=0)), 4),
            "macro_f1": macro_f1,
        }
        if macro_f1 > best_f1:
            best_f1 = macro_f1
            best_name = name
            best_model = clf

    # Refit best model on all labelled embeddings and save artifact
    best_model.fit(X, y)
    model_dir = Path("models") / modality
    model_dir.mkdir(parents=True, exist_ok=True)
    model_file = model_dir / f"best_{best_name}.joblib"
    joblib.dump(best_model, model_file)

    meta = {
        "modality": modality,
        "best_model": best_name,
        "best_macro_f1": best_f1,
        "classes": classes,
        "n_samples": len(ordered_ids),
        "embedding_dim": int(X.shape[1]),
        "cv_folds": int(n_splits),
        "seed": RANDOM_SEED,
        "model_path": str(model_file),
        "all_models": results,
    }
    print(f"[{modality.upper()}] Best: {best_name} (Macro-F1 = {best_f1}) -> {model_file}")
    return meta

def main():
    manifest = "data/02_cleaned/unified_manifest_preprocessed.csv"
    report = {
        "audio": evaluate_modality("audio", "data/03_features/embeddings/audio_embeddings.npy", manifest),
        "image": evaluate_modality("image", "data/03_features/embeddings/image_embeddings.npy", manifest),
    }
    Path("outputs/research/media").mkdir(parents=True, exist_ok=True)
    out_path = "outputs/research/media/baseline_comparison.json"
    with open(out_path, "w") as f:
        json.dump(report, f, indent=2)
    print(f"\nSaved classifier comparison -> {out_path}")

if __name__ == "__main__":
    main()
