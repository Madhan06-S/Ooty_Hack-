import json
from pathlib import Path
import librosa
import numpy as np


def extract_acoustic_morphology(audio_path: str, sr: int = 16000) -> dict:
    """Extract F0, spectral centroid, harmonicity proxy, and call duration."""
    y, _ = librosa.load(audio_path, sr=sr, mono=True)
    if len(y) == 0:
        return {"f0_median_hz": None, "spectral_centroid_hz": None, "duration_s": 0.0}

    f0 = librosa.yin(y, fmin=50, fmax=4000, sr=sr)
    f0_valid = f0[np.isfinite(f0) & (f0 > 50) & (f0 < 4000)]
    f0_median = float(np.median(f0_valid)) if len(f0_valid) > 0 else None

    centroid = librosa.feature.spectral_centroid(y=y, sr=sr)
    centroid_median = float(np.median(centroid))
    duration_s = float(len(y) / sr)

    return {
        "f0_median_hz": round(f0_median, 2) if f0_median else None,
        "f0_min_hz": round(float(np.percentile(f0_valid, 10)), 2) if len(f0_valid) > 0 else None,
        "f0_max_hz": round(float(np.percentile(f0_valid, 90)), 2) if len(f0_valid) > 0 else None,
        "spectral_centroid_hz": round(centroid_median, 2),
        "duration_s": round(duration_s, 3),
    }


def evaluate_allometric_consistency(
    estimated_body_mass_kg: float | None,
    observed_f0_hz: float | None,
    alpha: float = 6.2,
    beta: float = -0.33,
    tolerance_log_std: float = 0.85,
) -> dict:
    """
    Compares observed fundamental frequency (F0) against theoretical acoustic allometry:
        log(F0) = alpha + beta * log(M)
    Returns a consistency score in [0, 1] and flags mismatches for scientific review
    (never auto-rejects the observation).
    """
    if estimated_body_mass_kg is None or observed_f0_hz is None or estimated_body_mass_kg <= 0 or observed_f0_hz <= 0:
        return {
            "consistency_score": None,
            "expected_f0_hz": None,
            "flag_for_investigation": False,
            "reason": "Missing morphology or F0 measurement; skipped allometric check.",
        }

    expected_log_f0 = alpha + beta * np.log(estimated_body_mass_kg)
    observed_log_f0 = np.log(observed_f0_hz)
    expected_f0_hz = float(np.exp(expected_log_f0))
    z_error = abs(observed_log_f0 - expected_log_f0) / max(tolerance_log_std, 1e-6)

    consistency = float(np.exp(-0.5 * z_error ** 2))
    flag = consistency < 0.35

    reason = (
        f"Compatible with allometric range (expected ~{expected_f0_hz:.0f} Hz, observed {observed_f0_hz:.0f} Hz)."
        if not flag
        else f"Acoustic-morphology mismatch (expected ~{expected_f0_hz:.0f} Hz for {estimated_body_mass_kg:.1f} kg, "
             f"observed {observed_f0_hz:.0f} Hz). Flagged for review: possible different vocaliser, call type, or error."
    )

    return {
        "consistency_score": round(consistency, 4),
        "expected_f0_hz": round(expected_f0_hz, 2),
        "observed_f0_hz": round(observed_f0_hz, 2),
        "flag_for_investigation": flag,
        "reason": reason,
    }


def run_smoke_test():
    # Case 1: Large mammal (~250 kg) with low call (~85 Hz) -> compatible
    ok = evaluate_allometric_consistency(estimated_body_mass_kg=250.0, observed_f0_hz=85.0)
    # Case 2: Large mammal (~250 kg) paired with high-pitched bird call (~2400 Hz) -> mismatch flag
    mismatch = evaluate_allometric_consistency(estimated_body_mass_kg=250.0, observed_f0_hz=2400.0)

    out = {"compatible_case": ok, "mismatch_case": mismatch}
    Path("outputs/research/media").mkdir(parents=True, exist_ok=True)
    with open("outputs/research/media/module5_allometry_smoke_test.json", "w") as f:
        json.dump(out, f, indent=2)

    print("[Module 6 - Allometry] Compatible case:", ok["consistency_score"], "| Flag:", ok["flag_for_investigation"])
    print("[Module 6 - Allometry] Mismatch case:  ", mismatch["consistency_score"], "| Flag:", mismatch["flag_for_investigation"])


if __name__ == "__main__":
    run_smoke_test()
