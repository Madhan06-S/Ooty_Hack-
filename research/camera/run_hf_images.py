from pathlib import Path
import pandas as pd
import numpy as np
import cv2
import torch
import open_clip
from PIL import Image

img_dir = Path("data/01_raw/hf_images")
images = sorted(img_dir.glob("*.jpg"))
print(f"Found {len(images)} real camera-trap images.")

device = "mps" if torch.backends.mps.is_available() else "cpu"
model, _, preprocess = open_clip.create_model_and_transforms("ViT-B-32", pretrained="laion2b_s34b_b79k")
model = model.to(device).eval()

embeddings = {}
quality_rows = []

for p in images:
    img_bgr = cv2.imread(str(p))
    if img_bgr is None:
        continue
    gray = cv2.cvtColor(img_bgr, cv2.COLOR_BGR2GRAY)
    blur = float(cv2.Laplacian(gray, cv2.CV_64F).var())
    brightness = float(gray.mean())

    img_pil = Image.open(p).convert("RGB")
    inp = preprocess(img_pil).unsqueeze(0).to(device)
    with torch.no_grad():
        emb = model.encode_image(inp)
        emb = emb / emb.norm(dim=-1, keepdim=True)
    embeddings[p.stem] = emb.cpu().numpy().squeeze(0)

    quality_rows.append({
        "observation_id": p.stem,
        "image_path": str(p),
        "blur_score": round(blur, 2),
        "brightness": round(brightness, 2),
        "low_quality_flag": blur < 50.0 or brightness < 25.0,
    })

out_emb = Path("data/03_features/embeddings/hf_real_image_embeddings.npy")
out_emb.parent.mkdir(parents=True, exist_ok=True)
np.save(out_emb, embeddings)

q_df = pd.DataFrame(quality_rows)
out_csv = Path("outputs/research/camera/hf_image_quality.csv")
out_csv.parent.mkdir(parents=True, exist_ok=True)
q_df.to_csv(out_csv, index=False)

print(f"Extracted {len(embeddings)} real OpenCLIP embeddings on {device} -> {out_emb}")
print(f"Low-quality (blurry/dark) frames flagged: {int(q_df['low_quality_flag'].sum())} / {len(q_df)}")
print(f"Saved quality report -> {out_csv}")
