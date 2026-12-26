from pathlib import Path
from datasets import load_dataset

out_dir = Path("data/01_raw/hf_images")
out_dir.mkdir(parents=True, exist_ok=True)

ds = load_dataset("lila-bc-community/channel-islands-camera-traps", split="train", streaming=True)
count = 0
for i, sample in enumerate(ds.take(200)):
    img = sample.get("image")
    if img is not None:
        img.save(out_dir / f"hf_{i:04d}.jpg")
        count += 1

print(f"Saved {count} real camera-trap images to {out_dir}")
