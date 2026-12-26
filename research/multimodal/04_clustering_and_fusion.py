from pathlib import Path
import json
import numpy as np
import pandas as pd
import umap
import hdbscan
from sklearn.metrics import silhouette_score

def cluster_unknowns(embeddings: np.ndarray, obs_ids: list[str], min_cluster_size: int = 3) -> dict:
    """
    Reduces UNKNOWN_CANDIDATE embeddings via UMAP and clusters them with HDBSCAN.
    """
    n_samples = len(embeddings)
    if n_samples < max(4, min_cluster_size + 1):
        return {
            "n_clusters": 0,
            "silhouette_score": None,
            "labels": {oid: -1 for oid in obs_ids},
            "note": "Too few unknown samples for clustering",
        }

    n_neighbors = min(15, n_samples - 1)
    reducer = umap.UMAP(n_neighbors=n_neighbors, min_dist=0.1, n_components=2, random_state=42)
    coords_2d = reducer.fit_transform(embeddings)

    clusterer = hdbscan.HDBSCAN(min_cluster_size=min_cluster_size, metric="euclidean")
    cluster_labels = clusterer.fit_predict(coords_2d)

    unique_clusters = [c for c in set(cluster_labels) if c != -1]
    sil = None
    if len(unique_clusters) >= 2:
        valid_mask = cluster_labels != -1
        if valid_mask.sum() > len(unique_clusters):
            sil = round(float(silhouette_score(coords_2d[valid_mask], cluster_labels[valid_mask])), 4)

    return {
        "n_clusters": len(unique_clusters),
        "silhouette_score": sil,
        "labels": {oid: int(lbl) for oid, lbl in zip(obs_ids, cluster_labels)},
        "coords_2d": coords_2d.tolist(),
    }


def fuse_multimodal_evidence(
    audio_pred: dict | None,
    image_pred: dict | None,
    eco_prior: dict[str, float] | None = None,
    audio_quality: float = 1.0,
    image_quality: float = 1.0,
) -> dict:
    """
    Confidence-weighted fusion that preserves modality disagreement (conflict_detected)
    and gracefully handles missing modalities.
    """
    available = {}
    if audio_pred is not None:
        available["audio"] = (audio_pred, max(audio_quality, 0.05))
    if image_pred is not None:
        available["image"] = (image_pred, max(image_quality, 0.05))

    if not available:
        return {
            "final_class": "UNKNOWN",
            "final_status": "AMBIGUOUS",
            "final_confidence": 0.0,
            "conflict_detected": False,
            "explanation": "No modality evidence available.",
        }

    # Check if Audio and Vision disagree (challenge each other)
    conflict = False
    if "audio" in available and "image" in available:
        a_cls = available["audio"][0].get("predicted_class")
        i_cls = available["image"][0].get("predicted_class")
        if a_cls != i_cls and a_cls != "NOISE" and i_cls != "NOISE":
            conflict = True

    # Aggregate weighted confidence per class
    class_scores = {}
    total_weight = 0.0
    for mod_name, (pred, qual) in available.items():
        w = qual * float(pred.get("confidence", 0.5))
        cls = pred.get("predicted_class", "UNKNOWN")
        class_scores[cls] = class_scores.get(cls, 0.0) + w
        total_weight += qual

    # Apply ecological plausibility prior if provided
    if eco_prior:
        for cls in list(class_scores.keys()):
            prior = float(eco_prior.get(cls, 0.5))
            class_scores[cls] *= prior

    best_cls = max(class_scores.items(), key=lambda kv: kv[1])[0]
    norm_conf = round(float(min(class_scores[best_cls] / max(total_weight, 1e-6), 1.0)), 4)

    if best_cls == "UNKNOWN":
        status = "UNKNOWN_CANDIDATE"
    elif conflict and norm_conf < 0.65:
        status = "AMBIGUOUS"
    else:
        status = "KNOWN_SPECIES"

    explanation = (
        f"Evidence from {list(available.keys())}; "
        f"conflict={'YES' if conflict else 'NO'}; "
        f"ecological_prior={'applied' if eco_prior else 'none'}."
    )

    return {
        "final_class": best_cls,
        "final_status": status,
        "final_confidence": norm_conf,
        "conflict_detected": conflict,
        "explanation": explanation,
    }


def run_module4():
    Path("outputs/research/media").mkdir(parents=True, exist_ok=True)
    # Smoke test on synthetic unknown embeddings & conflicting modality predictions
    rng = np.random.default_rng(42)
    demo_unknown_embs = np.vstack([
        rng.normal(0.0, 0.15, (6, 16)),
        rng.normal(4.0, 0.15, (6, 16)),
    ])
    demo_ids = [f"UNK_{i+1:02d}" for i in range(len(demo_unknown_embs))]
    cluster_res = cluster_unknowns(demo_unknown_embs, demo_ids, min_cluster_size=3)

    fusion_res = fuse_multimodal_evidence(
        audio_pred={"predicted_class": "Nilgiritragus hylocrius", "confidence": 0.85},
        image_pred={"predicted_class": "Elephas maximus", "confidence": 0.78},
        eco_prior={"Nilgiritragus hylocrius": 0.9, "Elephas maximus": 0.3},
        audio_quality=0.92,
        image_quality=0.60,
    )

    report = {
        "clustering_smoke_test": {
            "n_clusters": cluster_res["n_clusters"],
            "silhouette_score": cluster_res["silhouette_score"],
        },
        "fusion_conflict_smoke_test": fusion_res,
    }
    with open("outputs/research/media/module4_smoke_test.json", "w") as f:
        json.dump(report, f, indent=2)

    print(f"[Module 4] Clustering found {cluster_res['n_clusters']} unknown clusters (silhouette={cluster_res['silhouette_score']})")
    print(f"[Module 4] Fusion conflict test -> {fusion_res}")


if __name__ == "__main__":
    run_module4()
