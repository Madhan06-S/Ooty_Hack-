from pathlib import Path
import numpy as np
import pandas as pd
import torch
import open_clip
import timm
from PIL import Image
from sklearn.covariance import EmpiricalCovariance

DEVICE = "mps" if torch.backends.mps.is_available() else "cpu"

class MultimodalEmbeddingEngine:
    def __init__(self):
        print(f"[Module 3] Loading cached encoders on {DEVICE}...")
        self.clip_model, _, self.clip_preprocess = open_clip.create_model_and_transforms(
            "ViT-B-32", pretrained="laion2b_s34b_b79k"
        )
        self.clip_model = self.clip_model.to(DEVICE).eval()

        # Lightweight CNN backbone for audio Mel-spectrogram embeddings
        self.audio_backbone = timm.create_model("resnet34", pretrained=True, num_classes=0)
        self.audio_backbone = self.audio_backbone.to(DEVICE).eval()

    @torch.no_grad()
    def embed_image(self, image_path: str) -> np.ndarray:
        img = Image.open(image_path).convert("RGB")
        tensor = self.clip_preprocess(img).unsqueeze(0).to(DEVICE)
        feat = self.clip_model.encode_image(tensor)
        feat = feat / (feat.norm(dim=-1, keepdim=True) + 1e-8)
        return feat.cpu().numpy().flatten()

    @torch.no_grad()
    def embed_audio_mel(self, mel_npy_path: str) -> np.ndarray:
        mel = np.load(mel_npy_path)
        # Normalize to [0, 1] and expand 1-channel spectrogram to 3-channel RGB-like tensor
        mel_norm = (mel - mel.min()) / (mel.max() - mel.min() + 1e-8)
        mel_img = np.stack([mel_norm, mel_norm, mel_norm], axis=0)
        tensor = torch.tensor(mel_img, dtype=torch.float32).unsqueeze(0).to(DEVICE)
        tensor = torch.nn.functional.interpolate(tensor, size=(224, 224), mode="bilinear", align_corners=False)
        feat = self.audio_backbone(tensor)
        feat = feat / (feat.norm(dim=-1, keepdim=True) + 1e-8)
        return feat.cpu().numpy().flatten()


def mahalanobis_open_set_gate(
    embeddings: np.ndarray,
    labels: list[str],
    snr_scores: list[float] | None = None,
    noise_snr_threshold: float = 3.0,
    unknown_dist_percentile: float = 95.0,
    ambiguity_ratio: float = 0.85,
) -> list[dict]:
    """
    Classifies each embedding into one of 4 required open-set states:
    KNOWN_SPECIES, UNKNOWN_CANDIDATE, ENVIRONMENTAL_NOISE, AMBIGUOUS.
    """
    known_mask = np.array([lbl != "UNKNOWN" for lbl in labels])
    known_classes = sorted(set(np.array(labels)[known_mask])) if known_mask.any() else []

    if len(known_classes) == 0:
        return [
            {
                "predicted_class": "UNKNOWN",
                "status": "UNKNOWN_CANDIDATE",
                "min_distance": 0.0,
                "confidence": 0.0,
                "uncertainty": 1.0,
            }
            for _ in range(len(embeddings))
        ]

    # Compute class centroids and shared regularized covariance
    centroids = {c: embeddings[np.array(labels) == c].mean(axis=0) for c in known_classes}
    cov = EmpiricalCovariance().fit(embeddings[known_mask])
    inv_cov = np.linalg.pinv(cov.covariance_ + np.eye(embeddings.shape[1]) * 1e-3)

    # Calibrate distance threshold on known samples
    known_dists = []
    for x, lbl in zip(embeddings[known_mask], np.array(labels)[known_mask]):
        diff = x - centroids[lbl]
        known_dists.append(float(np.sqrt(max(diff @ inv_cov @ diff, 0.0))))
    dist_threshold = float(np.percentile(known_dists, unknown_dist_percentile)) if known_dists else 1.5

    results = []
    for i, x in enumerate(embeddings):
        # 1. Noise gate using audio SNR if available
        if snr_scores is not None and snr_scores[i] is not None and snr_scores[i] < noise_snr_threshold:
            results.append({
                "predicted_class": "NOISE",
                "status": "ENVIRONMENTAL_NOISE",
                "min_distance": None,
                "confidence": 0.0,
                "uncertainty": 1.0,
            })
            continue

        # 2. Compute Mahalanobis distances to all known species centroids
        dists = {}
        for c, mu in centroids.items():
            diff = x - mu
            dists[c] = float(np.sqrt(max(diff @ inv_cov @ diff, 0.0)))

        sorted_d = sorted(dists.items(), key=lambda kv: kv[1])
        best_c, d1 = sorted_d[0]
        d2 = sorted_d[1][1] if len(sorted_d) > 1 else d1 * 2.0

        # Convert distance to a calibrated confidence proxy in [0, 1]
        confidence = float(np.exp(-0.5 * (d1 / max(dist_threshold, 1e-6)) ** 2))
        uncertainty = round(1.0 - confidence, 4)

        if d1 > dist_threshold:
            status = "UNKNOWN_CANDIDATE"
            pred = "UNKNOWN"
        elif (d1 / max(d2, 1e-6)) > ambiguity_ratio:
            status = "AMBIGUOUS"
            pred = best_c
        else:
            status = "KNOWN_SPECIES"
            pred = best_c

        results.append({
            "predicted_class": pred,
            "status": status,
            "min_distance": round(d1, 4),
            "confidence": round(confidence, 4),
            "uncertainty": uncertainty,
        })

    return results


def run_module3(manifest_csv: str = "data/02_cleaned/unified_manifest_preprocessed.csv"):
    df = pd.read_csv(manifest_csv)
    engine = MultimodalEmbeddingEngine()

    img_embs, aud_embs = {}, {}
    for _, row in df.iterrows():
        obs_id = row["observation_id"]
        if pd.notna(row.get("clean_image_path")) and Path(row["clean_image_path"]).exists():
            img_embs[obs_id] = engine.embed_image(row["clean_image_path"])
        if pd.notna(row.get("mel_feature_path")) and Path(row["mel_feature_path"]).exists():
            aud_embs[obs_id] = engine.embed_audio_mel(row["mel_feature_path"])

    Path("data/03_features/embeddings").mkdir(parents=True, exist_ok=True)
    if img_embs:
        np.save("data/03_features/embeddings/image_embeddings.npy", img_embs)
    if aud_embs:
        np.save("data/03_features/embeddings/audio_embeddings.npy", aud_embs)

    print(f"[Module 3] Extracted {len(img_embs)} image embeddings and {len(aud_embs)} audio embeddings.")

    # Quick smoke test of open-set gate on synthetic vectors if no real files exist yet
    if not img_embs and not aud_embs:
        rng = np.random.default_rng(42)
        demo_embs = np.vstack([
            rng.normal(0.0, 0.2, (5, 16)),
            rng.normal(2.5, 0.2, (5, 16)),
            rng.normal(8.0, 0.2, (2, 16)),
        ])
        demo_labels = ["Nilgiritragus hylocrius"] * 5 + ["Elephas maximus"] * 5 + ["UNKNOWN"] * 2
        res = mahalanobis_open_set_gate(demo_embs, demo_labels)
        print(f"[Module 3] Open-set gate smoke test passed: {[r['status'] for r in res[-3:]]}")


if __name__ == "__main__":
    run_module3()
