from pathlib import Path
import numpy as np
import pandas as pd
import soundfile as sf
import cv2

RAW = Path("data/01_raw")
(RAW / "audio").mkdir(parents=True, exist_ok=True)
(RAW / "images").mkdir(parents=True, exist_ok=True)
(RAW / "metadata").mkdir(parents=True, exist_ok=True)

sr = 16000
rng = np.random.default_rng(42)

def make_tone(freq_hz, duration_s=2.0, noise_level=0.05):
    t = np.linspace(0, duration_s, int(sr * duration_s), endpoint=False)
    sig = 0.6 * np.sin(2 * np.pi * freq_hz * t) + noise_level * rng.normal(0, 1, len(t))
    return sig.astype(np.float32)

def make_image(color_bgr, box_size=80):
    img = np.full((224, 224, 3), (30, 50, 30), dtype=np.uint8)
    noise = rng.integers(0, 20, img.shape, dtype=np.uint8)
    img = np.clip(img + noise, 0, 255).astype(np.uint8)
    c1 = 112 - box_size // 2
    c2 = 112 + box_size // 2
    cv2.rectangle(img, (c1, c1), (c2, c2), color_bgr, -1)
    return img

specs = [
    ("Nilgiri Tahr", 220, (120, 130, 140), 70, 2150, 14.0, 4),
    ("Asian Elephant", 95, (90, 95, 100), 110, 1100, 24.0, 4),
    ("Malabar Giant Squirrel", 1250, (40, 80, 160), 40, 1450, 21.0, 4),
    ("Unknown", 3100, (200, 60, 200), 55, 2200, 12.5, 4),
    ("NOISE", None, None, None, 1900, 15.0, 2),
]

rows = []
idx = 1
for label, freq, color, box, elev, temp, count in specs:
    for j in range(count):
        oid = f"OBS_{idx:04d}"
        a_path = str(RAW / "audio" / f"{oid}.wav")
        i_path = str(RAW / "images" / f"{oid}.jpg") if color else None

        if label == "NOISE":
            wav = (0.15 * rng.normal(0, 1, sr * 2)).astype(np.float32)
        else:
            wav = make_tone(freq + rng.normal(0, 15), noise_level=0.05)
        sf.write(a_path, wav, sr)

        if i_path:
            cv2.imwrite(i_path, make_image(color, box))

        rows.append({
            "observation_id": oid,
            "audio_path": a_path,
            "image_path": i_path,
            "timestamp": f"2026-12-19T06:{idx:02d}:00",
            "location": "Forest Zone A",
            "habitat": "Evergreen forest",
            "elevation_m": elev,
            "temp_c": temp,
            "species_label": label,
            "source": "Synthetic Benchmark",
        })
        idx += 1

df = pd.DataFrame(rows)
df.to_csv(RAW / "metadata" / "observations.csv", index=False)
print(f"[Sample Data] Created {len(df)} records in data/01_raw/")
