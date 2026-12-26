"""Memory-bounded media quality checks without offline model weights or disk writes."""
import numpy as np
from fastapi import HTTPException
from PIL import Image
import soundfile as sf


def analyze(file):
    name = file.filename or ""
    try:
        if name.lower().endswith((".jpg", ".jpeg", ".png", ".webp")):
            with Image.open(file.file, formats=["JPEG", "PNG", "WEBP"]) as image:
                if image.width * image.height > 24_000_000 or min(image.size) < 3:
                    raise HTTPException(422, "Unsupported image dimensions.")
                gray = np.asarray(image.convert("L"), dtype=np.float32)
            lap = (gray[2:, 1:-1] + gray[:-2, 1:-1] + gray[1:-1, 2:] +
                   gray[1:-1, :-2] - 4 * gray[1:-1, 1:-1])
            blur = float(lap.var())
            exposure = max(0, 1 - abs(float(gray.mean()) - 127) / 127)
            return dict(kind="image", filename=name, image_blur_score=round(blur, 3),
                        image_quality=round(.65 * min(1, blur / 300) + .35 * exposure, 3),
                        low_quality_flag=blur < 45, yolo_available=False, bboxes=[])
        if not name.lower().endswith((".wav", ".mp3", ".flac", ".ogg")):
            raise HTTPException(415, "Use WAV, MP3, FLAC, OGG, JPEG, PNG or WebP.")
        with sf.SoundFile(file.file) as audio:
            if audio.channels > 2 or not 0 < audio.frames <= 4_000_000:
                raise HTTPException(422, "Unsupported recording size or channel count.")
            rate = audio.samplerate
            y = audio.read(dtype="float32", always_2d=True).mean(axis=1)
        if not y.size or not np.isfinite(y).all():
            raise ValueError("Invalid samples")
        y -= y.mean()
        clipped = float((abs(y) > .99).mean())
        window = max(1, round(rate * .128))
        frames = np.lib.stride_tricks.sliding_window_view(
            np.pad(y, (window // 2, window // 2)), window
        )[::max(1, window // 4)]
        rms = np.sqrt((frames ** 2).mean(axis=1))
        floor, peak = np.percentile(rms, [15, 90]) + 1e-8
        snr = float(20 * np.log10(peak / floor))
        quality = float(np.clip((snr + 5) / 35, 0, 1)) * (1 - clipped)
        return dict(kind="audio", filename=name, duration_s=len(y) / rate,
                    audio_snr_db=round(snr, 2), audio_quality=round(quality, 3),
                    environmental_noise_flag=snr < 3)
    except (OSError, ValueError, sf.SoundFileError, Image.DecompressionBombError) as exc:
        raise HTTPException(422, "Cannot decode this media file.") from exc
