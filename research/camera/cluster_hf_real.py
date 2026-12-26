import json
from pathlib import Path
import numpy as np
import pandas as pd
import umap
import hdbscan
from sklearn.metrics import silhouette_score

emb_path = Path("data/03_features/embeddings/hf_real_image_embeddings.npy")
q_path = Path("outputs/research/camera/hf_image_quality.csv")

embs = np.load(emb_path, allow_pickle=True).item()
q_df = pd.read_csv(q_path)

ids = [oid for oid in q_df["observation_id"] if oid in embs]
X = np.vstack([embs[oid] for oid in ids])

reducer = umap.UMAP(n_neighbors=12, min_dist=0.1, n_components=5, random_state=42)
X_red = reducer.fit_transform(X)

clusterer = hdbscan.HDBSCAN(min_cluster_size=5, metric="euclidean")
labels = clusterer.fit_predict(X_red)

valid_mask = labels != -1
n_clusters = len(set(labels[valid_mask]))
sil = float(silhouette_score(X_red[valid_mask], labels[valid_mask])) if n_clusters >= 2 else None

out_df = q_df[q_df["observation_id"].isin(ids)].copy()
out_df["cluster_id"] = labels
out_csv = Path("outputs/research/camera/hf_real_clusters.csv")
out_df.to_csv(out_csv, index=False)

summary = {
    "total_real_images": len(ids),
    "n_clusters_found": n_clusters,
    "outliers_noise": int(np.sum(labels == -1)),
    "silhouette_score": round(sil, 4) if sil is not None else None,
    "cluster_sizes": {str(k): int(v) for k, v in pd.Series(labels).value_counts().sort_index().items()},
}
Path("outputs/research/camera/hf_real_clusters_summary.json").write_text(json.dumps(summary, indent=2))
print(json.dumps(summary, indent=2))
print(f"\nSaved -> {out_csv}")
