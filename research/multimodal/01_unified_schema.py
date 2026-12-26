import hashlib
import os
from pathlib import Path
import pandas as pd

TAXONOMY_MAP = {
    "nilgiri tahr": "Nilgiritragus hylocrius",
    "asian elephant": "Elephas maximus",
    "indian elephant": "Elephas maximus",
    "malabar giant squirrel": "Ratufa indica",
    "tiger": "Panthera tigris",
    "bengal tiger": "Panthera tigris",
    "unknown": "UNKNOWN",
    "": "UNKNOWN",
}

def file_sha256(filepath: str) -> str:
    h = hashlib.sha256()
    with open(filepath, "rb") as f:
        for chunk in iter(lambda: f.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()[:16]

def normalize_species(name) -> str:
    if pd.isna(name):
        return "UNKNOWN"
    key = str(name).strip().lower()
    return TAXONOMY_MAP.get(key, str(name).strip())

def build_unified_schema(
    raw_records: list[dict],
    output_csv: str = "data/02_cleaned/unified_manifest.csv",
) -> pd.DataFrame:
    seen_hashes = set()
    unified_rows = []

    df = pd.DataFrame(raw_records)
    if "timestamp" in df.columns:
        df["timestamp_dt"] = pd.to_datetime(df["timestamp"], errors="coerce")
        df = df.sort_values("timestamp_dt").reset_index(drop=True)
    else:
        df["timestamp_dt"] = pd.NaT

    for idx, row in df.iterrows():
        audio_path = row.get("audio_path") if pd.notna(row.get("audio_path")) else None
        image_path = row.get("image_path") if pd.notna(row.get("image_path")) else None

        audio_hash = file_sha256(audio_path) if audio_path and os.path.exists(audio_path) else None
        image_hash = file_sha256(image_path) if image_path and os.path.exists(image_path) else None
        combo_hash = f"{audio_hash}_{image_hash}"
        is_duplicate = (combo_hash != "None_None") and (combo_hash in seen_hashes)
        if not is_duplicate and combo_hash != "None_None":
            seen_hashes.add(combo_hash)

        elevation_m = float(row["elevation_m"]) if pd.notna(row.get("elevation_m")) else None
        temp_c = float(row["temp_c"]) if pd.notna(row.get("temp_c")) else None

        obs = {
            "observation_id": f"OBS_{idx + 1:04d}",
            "audio_path": audio_path,
            "image_path": image_path,
            "audio_hash": audio_hash,
            "image_hash": image_hash,
            "is_duplicate": is_duplicate,
            "timestamp": row["timestamp_dt"].isoformat() if pd.notna(row["timestamp_dt"]) else None,
            "location": str(row.get("location", "UNKNOWN")).strip(),
            "habitat": str(row.get("habitat", "UNKNOWN")).strip(),
            "elevation_m": elevation_m,
            "temp_c": temp_c,
            "species_label": normalize_species(row.get("species_label")),
            "source": str(row.get("source", "UNKNOWN")).strip(),
            "has_audio": audio_path is not None,
            "has_image": image_path is not None,
            "is_missing_elevation": elevation_m is None,
            "is_missing_temp": temp_c is None,
            "audio_quality": None,
            "image_quality": None,
            "audio_snr_db": None,
            "image_blur_score": None,
            "linked_evidence": bool(audio_path and image_path),
            "link_reason": "spatiotemporal_match" if (audio_path and image_path) else "single_modality",
        }
        unified_rows.append(obs)

    out_df = pd.DataFrame(unified_rows)
    Path(output_csv).parent.mkdir(parents=True, exist_ok=True)
    out_df.to_csv(output_csv, index=False)
    print(f"[Module 1] Saved {len(out_df)} unified records -> {output_csv}")
    return out_df

if __name__ == "__main__":
    sample = [
        {
            "audio_path": None,
            "image_path": None,
            "timestamp": "2026-12-19T06:30:00",
            "location": "Forest Zone A",
            "habitat": "Evergreen forest",
            "elevation_m": 2150,
            "temp_c": 14.2,
            "species_label": "Nilgiri Tahr",
            "source": "Camera trap 01",
        },
        {
            "audio_path": None,
            "image_path": None,
            "timestamp": "2026-12-19T06:32:00",
            "location": "Forest Zone A",
            "habitat": "Evergreen forest",
            "elevation_m": None,
            "temp_c": 14.0,
            "species_label": "Unknown",
            "source": "Acoustic Node 01",
        },
    ]
    build_unified_schema(sample)
