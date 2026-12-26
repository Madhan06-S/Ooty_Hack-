import importlib.util
import json
from pathlib import Path
import numpy as np
import pandas as pd

def load_module(name: str, path: str):
    spec = importlib.util.spec_from_file_location(name, path)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod

m1 = load_module("m1", "research/multimodal/01_unified_schema.py")
m2 = load_module("m2", "research/multimodal/02_modality_preprocessing.py")
m3 = load_module("m3", "research/multimodal/03_embeddings_and_openset.py")
m4 = load_module("m4", "research/multimodal/04_clustering_and_fusion.py")
m5 = load_module("m5", "research/multimodal/05_biological_consistency.py")

def main():
    meta_csv = Path("data/01_raw/metadata/observations.csv")
    if not meta_csv.exists():
        raise FileNotFoundError(f"Missing {meta_csv}. Run generate_sample_data.py or place real data in data/01_raw/.")

    print("\n=== [1/5] Unified Data Integration ===")
    raw_df = pd.read_csv(meta_csv)
    manifest_df = m1.build_unified_schema(raw_df.to_dict(orient="records"))

    print("\n=== [2/5] Modality-Specific Preprocessing ===")
    prep_df = m2.run_preprocessing("data/02_cleaned/unified_manifest.csv")

    print("\n=== [3/5] Multimodal Embeddings & Open-Set Gate ===")
    m3.run_module3("data/02_cleaned/unified_manifest_preprocessed.csv")

    img_emb_path = Path("data/03_features/embeddings/image_embeddings.npy")
    aud_emb_path = Path("data/03_features/embeddings/audio_embeddings.npy")
    img_embs = np.load(img_emb_path, allow_pickle=True).item() if img_emb_path.exists() else {}
    aud_embs = np.load(aud_emb_path, allow_pickle=True).item() if aud_emb_path.exists() else {}

    ordered_ids = [oid for oid in prep_df["observation_id"] if oid in aud_embs]
    if ordered_ids:
        X_aud = np.vstack([aud_embs[oid] for oid in ordered_ids])
        y_raw = [prep_df.loc[prep_df["observation_id"] == oid, "species_label"].values[0] for oid in ordered_ids]
        snr_vals = [
            float(prep_df.loc[prep_df["observation_id"] == oid, "audio_snr_db"].values[0])
            if pd.notna(prep_df.loc[prep_df["observation_id"] == oid, "audio_snr_db"].values[0])
            else None
            for oid in ordered_ids
        ]
        # Treat NOISE as UNKNOWN during centroid fitting so it doesn't pollute known species
        fit_labels = ["UNKNOWN" if y in ("UNKNOWN", "NOISE") else y for y in y_raw]
        osr_results = m3.mahalanobis_open_set_gate(X_aud, fit_labels, snr_scores=snr_vals, noise_snr_threshold=-1.0)
    else:
        osr_results = []

    print("\n=== [4/5] Unknown Clustering & Acoustic Allometry ===")
    unknown_ids = [oid for oid, r in zip(ordered_ids, osr_results) if r["status"] == "UNKNOWN_CANDIDATE"]
    if len(unknown_ids) >= 4:
        X_unk = np.vstack([aud_embs[oid] for oid in unknown_ids])
        cluster_res = m4.cluster_unknowns(X_unk, unknown_ids, min_cluster_size=2)
    else:
        cluster_res = {"n_clusters": 0, "silhouette_score": None, "labels": {oid: -1 for oid in unknown_ids}}

    mass_map = {
        "Nilgiritragus hylocrius": 90.0,
        "Elephas maximus": 3500.0,
        "Ratufa indica": 2.0,
    }
    records = []
    for oid, r in zip(ordered_ids, osr_results):
        row = prep_df.loc[prep_df["observation_id"] == oid].iloc[0]
        ac_feat = m5.extract_acoustic_morphology(row["clean_audio_path"]) if pd.notna(row.get("clean_audio_path")) else {}
        est_mass = mass_map.get(r["predicted_class"])
        allom = m5.evaluate_allometric_consistency(est_mass, ac_feat.get("f0_median_hz"))
        c_id = cluster_res["labels"].get(oid, -1)
        sig_qual = float(row["audio_quality"]) if pd.notna(row.get("audio_quality")) else 0.5
        records.append({
            "observation_id": oid,
            "ground_truth": row["species_label"],
            "predicted_class": r["predicted_class"],
            "status": r["status"],
            "confidence": r["confidence"],
            "cluster_id": c_id,
            "f0_median_hz": ac_feat.get("f0_median_hz"),
            "allometry_score": allom.get("consistency_score"),
            "allometry_flag": allom.get("flag_for_investigation", False),
            "audio_quality": round(sig_qual, 3),
        })

    out_df = pd.DataFrame(records)
    Path("outputs/research/media").mkdir(parents=True, exist_ok=True)
    out_csv = "outputs/research/media/pipeline_predictions.csv"
    out_df.to_csv(out_csv, index=False)

    print("\n=== [5/5] Summary ===")
    summary = {
        "total_processed": len(out_df),
        "status_counts": out_df["status"].value_counts().to_dict() if len(out_df) else {},
        "unknown_clusters_found": cluster_res["n_clusters"],
        "unknown_silhouette": cluster_res["silhouette_score"],
        "allometry_flags": int(out_df["allometry_flag"].sum()) if len(out_df) else 0,
        "predictions_csv": out_csv,
    }
    with open("outputs/research/media/run_all_summary.json", "w") as f:
        json.dump(summary, f, indent=2)

    print(json.dumps(summary, indent=2))
    print(f"\nSaved full per-observation results -> {out_csv}")

if __name__ == "__main__":
    main()
