from pathlib import Path
import cv2
import librosa
import numpy as np
import pandas as pd
import soundfile as sf
from scipy.signal import butter, filtfilt

# Optional: load your already-cached yolo11n.pt for animal cropping
try:
    from ultralytics import YOLO
    YOLO_MODEL = YOLO("yolo11n.pt") if Path("yolo11n.pt").exists() else None
except Exception:
    YOLO_MODEL = None

def bandpass_filter(y: np.ndarray, sr: int, lowcut: float = 100.0, highcut: float = 7500.0) -> np.ndarray:
    nyq = 0.5 * sr
    low = max(lowcut / nyq, 0.001)
    high = min(highcut / nyq, 0.999)
    b, a = butter(4, [low, high], btype="band")
    return filtfilt(b, a, y)

def preprocess_audio(obs_id: str, audio_path: str, target_sr: int = 16000) -> dict:
    y, sr = librosa.load(audio_path, sr=target_sr, mono=True)
    if len(y) == 0:
        return {"audio_quality": 0.0, "audio_snr_db": -20.0}

    # 1. Remove DC offset & handle clipping
    y = y - np.mean(y)
    max_amp = np.max(np.abs(y)) + 1e-8
    clipped_ratio = float(np.mean(np.abs(y) > 0.99))
    y = y / max_amp

    # 2. Band-pass filter (preserves most wildlife bioacoustics, drops wind rumble)
    y_filt = bandpass_filter(y, target_sr)

    # 3. Estimate SNR (signal RMS vs lowest-energy noise floor frames)
    rms = librosa.feature.rms(y=y_filt)[0]
    noise_floor = np.percentile(rms, 15) + 1e-8
    signal_peak = np.percentile(rms, 90) + 1e-8
    snr_db = float(20 * np.log10(signal_peak / noise_floor))

    # 4. Save cleaned waveform (raw file stays untouched in data/01_raw/)
    clean_path = Path(f"data/02_cleaned/audio/{obs_id}.wav")
    clean_path.parent.mkdir(parents=True, exist_ok=True)
    sf.write(str(clean_path), y_filt, target_sr)

    # 5. Extract & save Log-Mel spectrogram
    mel = librosa.feature.melspectrogram(y=y_filt, sr=target_sr, n_mels=64, fmin=50, fmax=8000)
    log_mel = librosa.power_to_db(mel, ref=np.max)
    feat_path = Path(f"data/03_features/audio/{obs_id}_mel.npy")
    feat_path.parent.mkdir(parents=True, exist_ok=True)
    np.save(str(feat_path), log_mel)

    # Quality score [0, 1] combining SNR and clipping penalty
    norm_snr = np.clip((snr_db + 5.0) / 35.0, 0.0, 1.0)
    quality = float(np.clip(norm_snr * (1.0 - clipped_ratio), 0.0, 1.0))

    return {
        "audio_quality": round(quality, 3),
        "audio_snr_db": round(snr_db, 2),
        "clean_audio_path": str(clean_path),
        "mel_feature_path": str(feat_path),
    }

def preprocess_image(obs_id: str, image_path: str, img_size: int = 224) -> dict:
    img = cv2.imread(image_path)
    if img is None:
        return {"image_quality": 0.0, "image_blur_score": 0.0}

    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    blur_score = float(cv2.Laplacian(gray, cv2.CV_64F).var())
    brightness = float(np.mean(gray))

    # Optional animal region crop using cached YOLO11n
    crop = img
    if YOLO_MODEL is not None:
        results = YOLO_MODEL(img, verbose=False)
        boxes = results[0].boxes
        if len(boxes) > 0:
            best_idx = int(boxes.conf.argmax())
            x1, y1, x2, y2 = map(int, boxes.xyxy[best_idx].tolist())
            h, w = img.shape[:2]
            x1, y1 = max(0, x1), max(0, y1)
            x2, y2 = min(w, x2), min(h, y2)
            if (x2 - x1) > 16 and (y2 - y1) > 16:
                crop = img[y1:y2, x1:x2]

    resized = cv2.resize(crop, (img_size, img_size))
    clean_path = Path(f"data/02_cleaned/images/{obs_id}.jpg")
    clean_path.parent.mkdir(parents=True, exist_ok=True)
    cv2.imwrite(str(clean_path), resized)

    # Quality score [0, 1] combining sharpness and exposure
    sharp_score = np.clip(blur_score / 300.0, 0.0, 1.0)
    exposure_score = 1.0 - np.clip(abs(brightness - 127.0) / 127.0, 0.0, 1.0)
    quality = float(np.clip(0.65 * sharp_score + 0.35 * exposure_score, 0.0, 1.0))

    return {
        "image_quality": round(quality, 3),
        "image_blur_score": round(blur_score, 2),
        "clean_image_path": str(clean_path),
    }

def run_preprocessing(manifest_csv: str = "data/02_cleaned/unified_manifest.csv"):
    df = pd.read_csv(manifest_csv)
    for i, row in df.iterrows():
        obs_id = row["observation_id"]
        if row.get("has_audio") and pd.notna(row.get("audio_path")) and Path(row["audio_path"]).exists():
            res = preprocess_audio(obs_id, row["audio_path"])
            for k, v in res.items():
                df.at[i, k] = v
        if row.get("has_image") and pd.notna(row.get("image_path")) and Path(row["image_path"]).exists():
            res = preprocess_image(obs_id, row["image_path"])
            for k, v in res.items():
                df.at[i, k] = v

    out_path = "data/02_cleaned/unified_manifest_preprocessed.csv"
    df.to_csv(out_path, index=False)
    print(f"[Module 2] Completed modality-specific preprocessing -> {out_path}")
    return df

if __name__ == "__main__":
    run_preprocessing()
